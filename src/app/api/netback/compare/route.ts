import { NextResponse } from "next/server";
import { z } from "zod";
import { rankSellingOptions } from "@/domain/netback";
import { toPaise } from "@/domain/money";
import { getMarketPricesWithFreshness } from "@/lib/market-data/adapter";
import { apiError } from "@/lib/security/api-response";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { parseJsonBody } from "@/lib/security/route-helpers";
import { buildDefaultSellingOptionsForCommodity } from "@/lib/store/seed-data";

const CustomCostOverrideSchema = z.object({
  optionId: z.string().min(1).max(80),
  transportRupeesPerUnit: z.number().min(0).max(50_000).optional(),
  loadingRupeesPerUnit: z.number().min(0).max(50_000).optional(),
  packagingRupeesPerUnit: z.number().min(0).max(50_000).optional(),
  commissionPercent: z.number().min(0).max(30).optional(),
  qualityDeductionRupees: z.number().min(0).max(100_000).optional(),
  otherFixedRupees: z.number().min(0).max(100_000).optional(),
});

const NetbackRequestSchema = z.object({
  commodityId: z.string().min(1).max(60),
  quantity: z.number().positive().max(100_000),
  unit: z.enum(["kg", "quintal", "tonne"]),
  grade: z.string().max(40).optional(),
  variety: z.string().max(60).optional(),
  costOverrides: z.array(CustomCostOverrideSchema).max(10).optional(),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`netback:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Rate limit exceeded.", [], {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  const parsed = await parseJsonBody(request, NetbackRequestSchema);
  if (!parsed.ok) return parsed.response;

  const feed = await getMarketPricesWithFreshness({
    commodityId: parsed.data.commodityId,
  });

  const baseOptions = buildDefaultSellingOptionsForCommodity(
    parsed.data.commodityId,
    feed.records
  );

  const overrideMap = new Map(
    (parsed.data.costOverrides ?? []).map((o) => [o.optionId, o])
  );

  const optionsWithOverrides = baseOptions.map((opt) => {
    const ov = overrideMap.get(opt.id) ?? overrideMap.get("all");
    if (!ov) return opt;

    const costs = [...opt.costs];
    const replaceOrPush = (
      costType: "transport" | "loading" | "packaging",
      rupees: number | undefined,
      note: string
    ) => {
      if (rupees === undefined) return;
      const idx = costs.findIndex((c) => c.costType === costType);
      const item = {
        id: `${opt.id}-${costType}-usr`,
        costType,
        calculationType: "per_unit" as const,
        amountValue: toPaise(rupees),
        unit: parsed.data.unit,
        assumptionNote: note,
        sourceType: "user_input" as const,
      };
      if (idx >= 0) costs[idx] = item;
      else costs.push(item);
    };

    replaceOrPush("transport", ov.transportRupeesPerUnit, "Farmer-entered transport rate");
    replaceOrPush("loading", ov.loadingRupeesPerUnit, "Farmer-entered loading & hamali");
    replaceOrPush("packaging", ov.packagingRupeesPerUnit, "Farmer-entered packaging cost");

    if (ov.commissionPercent !== undefined) {
      const idx = costs.findIndex((c) => c.costType === "commission");
      const item = {
        id: `${opt.id}-comm-usr`,
        costType: "commission" as const,
        calculationType: "percentage" as const,
        amountValue: Math.round(ov.commissionPercent * 100),
        assumptionNote: `Farmer-entered ${ov.commissionPercent}% mandi commission`,
        sourceType: "user_input" as const,
      };
      if (idx >= 0) costs[idx] = item;
      else costs.push(item);
    }

    if (ov.qualityDeductionRupees !== undefined && ov.qualityDeductionRupees > 0) {
      costs.push({
        id: `${opt.id}-qual-usr`,
        costType: "quality_deduction",
        calculationType: "fixed",
        amountValue: toPaise(ov.qualityDeductionRupees),
        assumptionNote: "Farmer-entered expected quality/moisture deduction",
        sourceType: "user_input",
      });
    }

    if (ov.otherFixedRupees !== undefined && ov.otherFixedRupees > 0) {
      costs.push({
        id: `${opt.id}-oth-usr`,
        costType: "other",
        calculationType: "fixed",
        amountValue: toPaise(ov.otherFixedRupees),
        assumptionNote: "Farmer-entered additional mandi/weighing fee",
        sourceType: "user_input",
      });
    }

    return { ...opt, costs };
  });

  const ranked = rankSellingOptions({
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    farmerGrade: parsed.data.grade,
    farmerVariety: parsed.data.variety,
    options: optionsWithOverrides,
  });

  return NextResponse.json({
    rankedOptions: ranked,
    providerUsed: feed.providerUsed,
    notice: feed.notice,
    isEstimateOnly: true,
  });
}
