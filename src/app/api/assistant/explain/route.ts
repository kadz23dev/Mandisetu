import { NextResponse } from "next/server";
import {
  classifyAdvisorQuery,
  GeminiExplainRequestSchema,
} from "@/domain/gemini-schema";
import { rankSellingOptions } from "@/domain/netback";
import { generateGroundedAdvice } from "@/lib/ai/gemini";
import { getMarketPricesWithFreshness } from "@/lib/market-data/adapter";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  parseJsonBody,
  verifySameOriginIfPresent,
} from "@/lib/security/route-helpers";
import {
  listBuyersAndRequirements,
  listCollectiveLotsWithReadiness,
  listFarmerPledges,
  listOrdersWorkspace,
} from "@/lib/store/repository";
import { buildDefaultSellingOptionsForCommodity } from "@/lib/store/seed-data";

export async function POST(request: Request) {
  if (!verifySameOriginIfPresent(request)) {
    return apiError(403, "FORBIDDEN", "Cross-origin AI request rejected.");
  }

  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }

  const rl = checkRateLimit(`ai:${actor.uid}`, 12, 60_000);
  if (!rl.allowed) {
    return apiError(
      429,
      "RATE_LIMITED",
      "AI advisor rate limit reached. Please wait a moment.",
      [],
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const parsed = await parseJsonBody(request, GeminiExplainRequestSchema);
  if (!parsed.ok) return parsed.response;

  const [feed, lotsData, buyerData, pledges, ordersData] = await Promise.all([
    getMarketPricesWithFreshness({ commodityId: parsed.data.commodityId }),
    listCollectiveLotsWithReadiness(actor),
    listBuyersAndRequirements(actor),
    listFarmerPledges(actor),
    listOrdersWorkspace(actor),
  ]);

  const intentCategory = classifyAdvisorQuery(parsed.data.userQuestion);

  const options = buildDefaultSellingOptionsForCommodity(
    parsed.data.commodityId,
    feed.records
  );
  const rankedOptions = rankSellingOptions({
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    farmerGrade: parsed.data.grade,
    options,
  });

  const targetLotEntry =
    lotsData.find((l) =>
      parsed.data.lotId
        ? l.lot.id === parsed.data.lotId
        : l.lot.commodityId === parsed.data.commodityId
    ) ?? lotsData[0];

  const relevantOffers = targetLotEntry
    ? buyerData.offers.filter((o) => o.lotId === targetLotEntry.lot.id)
    : buyerData.offers;

  const advice = await generateGroundedAdvice({
    locale: parsed.data.locale,
    actorRole: actor.role,
    intentCategory,
    commodityId: parsed.data.commodityId,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    marketRecords: feed.records,
    rankedOptions,
    lot: targetLotEntry?.lot,
    lotReadiness: targetLotEntry?.readiness,
    offers: relevantOffers,
    pledges,
    orders: ordersData.orders,
    settlements: ordersData.settlements,
    userQuestion: parsed.data.userQuestion,
  });

  return NextResponse.json({
    ...advice,
    intentCategory,
    deterministicSnapshot: {
      bestOption: rankedOptions[0] ?? null,
      lotReadiness: targetLotEntry?.readiness ?? null,
      ordersCount: ordersData.orders.length,
      pledgesCount: pledges.length,
    },
  });
}
