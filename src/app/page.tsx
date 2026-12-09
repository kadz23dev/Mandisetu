import { rankSellingOptions } from "@/domain/netback";
import { generateGroundedAdvice } from "@/lib/ai/gemini";
import { getMarketPricesWithFreshness } from "@/lib/market-data/adapter";
import { resolveActor } from "@/lib/security/auth-guard";
import {
  listBuyersAndRequirements,
  listCollectiveLotsWithReadiness,
  listFarmerPledges,
  listOrdersWorkspace,
} from "@/lib/store/repository";
import { buildDefaultSellingOptionsForCommodity } from "@/lib/store/seed-data";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const resolved = await resolveActor(undefined, {
    allowDefaultDemoRead: true,
  });
  const actor = resolved ?? {
    uid: "public-preview",
    displayName: "Guest Farmer",
    role: "farmer" as const,
    requestedRole: "farmer" as const,
    approvalStatus: "active" as const,
    isDemoSession: true,
    authProvider: "demo_sandbox" as const,
  };

  const [feed, lotsData, pledges, ordersData, buyerData] = await Promise.all([
    getMarketPricesWithFreshness({ commodityId: "onion" }),
    listCollectiveLotsWithReadiness(actor),
    listFarmerPledges(actor),
    listOrdersWorkspace(actor),
    listBuyersAndRequirements(actor),
  ]);

  const sellingOptions = buildDefaultSellingOptionsForCommodity(
    "onion",
    feed.records
  );
  const rankedOptions = rankSellingOptions({
    quantity: 12,
    unit: "quintal",
    farmerGrade: "Grade A",
    farmerVariety: "Red Nasik",
    options: sellingOptions,
  });

  const featuredEntry = lotsData[0] ?? null;
  const pledgedStockQuintal = pledges.reduce(
    (sum, p) => sum + p.availableQuantity,
    0
  );

  // Build concise multilingual summaries for instant zero-flicker switch on dashboard
  const [mrAdvice, hiAdvice, enAdvice] = await Promise.all([
    generateGroundedAdvice({
      locale: "mr",
      commodityId: "onion",
      quantity: 12,
      unit: "quintal",
      rankedOptions,
      lot: featuredEntry?.lot,
      lotReadiness: featuredEntry?.readiness,
      offers: [],
    }),
    generateGroundedAdvice({
      locale: "hi",
      commodityId: "onion",
      quantity: 12,
      unit: "quintal",
      rankedOptions,
      lot: featuredEntry?.lot,
      lotReadiness: featuredEntry?.readiness,
      offers: [],
    }),
    generateGroundedAdvice({
      locale: "en",
      commodityId: "onion",
      quantity: 12,
      unit: "quintal",
      rankedOptions,
      lot: featuredEntry?.lot,
      lotReadiness: featuredEntry?.readiness,
      offers: [],
    }),
  ]);

  return (
    <DashboardClient
      rankedOptions={rankedOptions}
      featuredLot={featuredEntry?.lot ?? null}
      featuredReadiness={featuredEntry?.readiness ?? null}
      recentOrder={ordersData.orders[0] ?? null}
      recentSettlement={ordersData.settlements[0] ?? null}
      pledgedStockQuintal={pledgedStockQuintal}
      activeLotsCount={lotsData.length}
      allLots={lotsData}
      buyerOffers={buyerData.offers}
      buyerRequirementsCount={buyerData.requirements.length}
      pendingPledgesCount={
        pledges.filter((p) => p.status === "submitted" || p.status === "accepted").length
      }
      aiSummaryTextByLocale={{
        mr: `${mrAdvice.explanation.whyBetter} ${mrAdvice.explanation.collectiveSellingAdvice}`,
        hi: `${hiAdvice.explanation.whyBetter} ${hiAdvice.explanation.collectiveSellingAdvice}`,
        en: `${enAdvice.explanation.whyBetter} ${enAdvice.explanation.collectiveSellingAdvice}`,
      }}
    />
  );
}
