import { NextResponse } from "next/server";
import { GeminiExplainRequestSchema } from "@/domain/gemini-schema";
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

  const [feed, lotsData, buyerData] = await Promise.all([
    getMarketPricesWithFreshness({ commodityId: parsed.data.commodityId }),
    listCollectiveLotsWithReadiness(actor),
    listBuyersAndRequirements(),
  ]);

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
    : [];

  const advice = await generateGroundedAdvice({
    locale: parsed.data.locale,
    commodityId: parsed.data.commodityId,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    rankedOptions,
    lot: targetLotEntry?.lot,
    lotReadiness: targetLotEntry?.readiness,
    offers: relevantOffers,
    userQuestion: parsed.data.userQuestion,
  });

  return NextResponse.json({
    ...advice,
    deterministicSnapshot: {
      bestOption: rankedOptions[0] ?? null,
      lotReadiness: targetLotEntry?.readiness ?? null,
    },
  });
}
