import { evaluatePriceFreshness } from "./freshness";
import { applyBasisPoints, formatINR, multiplyPaiseByQuantity } from "./money";
import type {
  CostEstimateInput,
  CostLineBreakdown,
  NetbackResult,
  SellingOptionInput,
  WeightUnit,
} from "./types";
import { convertPricePerUnitPaise, convertQuantity } from "./units";

export interface NetbackCalculationParams {
  quantity: number;
  unit: WeightUnit;
  farmerGrade?: string;
  farmerVariety?: string;
  options: SellingOptionInput[];
  referenceNow?: Date;
}

/**
 * Deterministic Netback Intelligence Engine.
 * Calculates gross sale value, itemised costs (per-unit, fixed, percentage),
 * total estimated costs, estimated net realisation, and net per quintal.
 * Ranks feasible options strictly by estimated net realisation — NEVER headline price.
 *
 * Complexity:
 * - Single option evaluation: O(C) time, O(C) space where C = cost lines.
 * - Ranking N selling options (`rankSellingOptions`): O(N * C + N log N) time, O(N) space.
 */
export function calculateSingleNetback(
  option: SellingOptionInput,
  quantity: number,
  unit: WeightUnit,
  farmerGrade?: string,
  farmerVariety?: string,
  referenceNow: Date = new Date()
): NetbackResult {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }
  if (!Number.isFinite(option.pricePerUnitPaise) || option.pricePerUnitPaise < 0) {
    throw new Error("Price per unit cannot be negative");
  }

  const normalizedQuantityQuintal = convertQuantity(quantity, unit, "quintal");
  if (normalizedQuantityQuintal <= 0) {
    throw new Error("Normalized quantity in quintals must be positive");
  }

  // Convert option price to the farmer's input unit and to quintals for apples-to-apples headline comparison
  const priceInFarmerUnitPaise = convertPricePerUnitPaise(
    option.pricePerUnitPaise,
    option.unit,
    unit
  );
  const headlinePricePerQuintalPaise = convertPricePerUnitPaise(
    option.pricePerUnitPaise,
    option.unit,
    "quintal"
  );

  const grossValuePaise = multiplyPaiseByQuantity(priceInFarmerUnitPaise, quantity);

  const costLines: CostLineBreakdown[] = option.costs.map((cost) =>
    computeCostLine(cost, quantity, unit, grossValuePaise)
  );

  const totalCostsPaise = costLines.reduce((sum, c) => sum + c.computedPaise, 0);
  const estimatedNetPaise = grossValuePaise - totalCostsPaise;
  const estimatedNetPerQuintalPaise = Math.round(
    (estimatedNetPaise * 1000) / Math.round(normalizedQuantityQuintal * 1000)
  );

  const freshnessEval = evaluatePriceFreshness(option.observedOn, referenceNow);
  const warnings: string[] = [];
  const missingAssumptions: string[] = [];

  if (freshnessEval.isStale) {
    warnings.push(
      `Price record is ${freshnessEval.status} (observed ${option.observedOn}). Confirm current rate before dispatching.`
    );
  }
  if (option.sourceType === "official_agmarknet") {
    warnings.push(
      "Reported mandi modal price is a reference only, not a guaranteed sale price."
    );
  }
  if (option.isDemo) {
    warnings.push(
      "DEMO: Illustrative synthetic market/cost values — not live market data."
    );
  }
  if (
    farmerGrade &&
    option.grade &&
    farmerGrade.toLowerCase() !== option.grade.toLowerCase()
  ) {
    warnings.push(
      `Grade mismatch: your produce is ${farmerGrade}, option quotes ${option.grade}.`
    );
  }
  if (
    farmerVariety &&
    option.variety &&
    farmerVariety.toLowerCase() !== option.variety.toLowerCase()
  ) {
    warnings.push(
      `Variety difference: your produce is ${farmerVariety}, option quotes ${option.variety}.`
    );
  }

  const hasTransportCost = option.costs.some((c) => c.costType === "transport");
  if (!hasTransportCost) {
    missingAssumptions.push("Transport cost assumption is missing.");
  }
  const hasHandlingOrLoading = option.costs.some(
    (c) => c.costType === "loading" || c.costType === "handling"
  );
  if (!hasHandlingOrLoading) {
    missingAssumptions.push("Loading/handling cost assumption is missing.");
  }

  if (estimatedNetPaise <= 0) {
    warnings.push(
      "Estimated net payout is zero or negative after deducting listed expenses."
    );
  }

  const userProvidedCostCount = costLines.filter(
    (c) => c.sourceType === "user_input"
  ).length;
  const estimatedCostCount = costLines.length - userProvidedCostCount;

  // Feasible if quantity > 0 and unit is valid (options with missing critical info still get flagged)
  const feasible = estimatedNetPaise > 0;

  return {
    optionId: option.id,
    optionType: option.optionType,
    label: option.label,
    marketName: option.marketName,
    district: option.district,
    commodityId: option.commodityId,
    variety: option.variety,
    grade: option.grade,
    quantity,
    unit,
    normalizedQuantityQuintal,
    headlinePricePerQuintalPaise,
    grossValuePaise,
    costLines,
    totalCostsPaise,
    estimatedNetPaise,
    estimatedNetPerQuintalPaise,
    freshness: freshnessEval.status,
    sourceType: option.sourceType,
    provider: option.provider,
    observedOn: option.observedOn,
    isDemo: option.isDemo,
    isEstimate: true,
    rank: 0, // assigned during ranking
    feasible,
    warnings,
    missingAssumptions,
    userProvidedCostCount,
    estimatedCostCount,
    whyRankedHere: "",
    paymentTerms: option.paymentTerms,
  };
}

function computeCostLine(
  cost: CostEstimateInput,
  quantity: number,
  targetUnit: WeightUnit,
  grossValuePaise: number
): CostLineBreakdown {
  if (!Number.isFinite(cost.amountValue) || cost.amountValue < 0) {
    throw new Error(`Cost item ${cost.costType} cannot be negative`);
  }

  let computedPaise = 0;
  if (cost.calculationType === "fixed") {
    computedPaise = Math.round(cost.amountValue);
  } else if (cost.calculationType === "per_unit") {
    const costUnit = cost.unit ?? targetUnit;
    const rateInTargetUnit = convertPricePerUnitPaise(
      cost.amountValue,
      costUnit,
      targetUnit
    );
    computedPaise = multiplyPaiseByQuantity(rateInTargetUnit, quantity);
  } else if (cost.calculationType === "percentage") {
    // amountValue is in basis points (100 = 1%)
    computedPaise = applyBasisPoints(grossValuePaise, cost.amountValue);
  }

  return {
    id: cost.id,
    costType: cost.costType,
    label: cost.label,
    calculationType: cost.calculationType,
    computedPaise,
    assumptionNote: cost.assumptionNote,
    sourceType: cost.sourceType,
  };
}

/**
 * Ranks all selling options by feasible estimated net realisation descending.
 * Never ranks by headline price alone.
 */
export function rankSellingOptions(
  params: NetbackCalculationParams
): NetbackResult[] {
  const referenceNow = params.referenceNow ?? new Date();
  const computed = params.options.map((option) =>
    calculateSingleNetback(
      option,
      params.quantity,
      params.unit,
      params.farmerGrade,
      params.farmerVariety,
      referenceNow
    )
  );

  // Sort: feasible options first, then highest estimatedNetPaise, then fresher price
  computed.sort((a, b) => {
    if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
    if (b.estimatedNetPaise !== a.estimatedNetPaise) {
      return b.estimatedNetPaise - a.estimatedNetPaise;
    }
    return b.observedOn.localeCompare(a.observedOn);
  });

  const highestHeadline =
    computed.length > 0
      ? computed.reduce((best, curr) =>
          curr.headlinePricePerQuintalPaise > best.headlinePricePerQuintalPaise
            ? curr
            : best
        )
      : undefined;

  return computed.map((item, idx) => {
    const rank = idx + 1;
    const nextItem = computed[idx + 1];
    let whyRankedHere: string;

    if (rank === 1) {
      const advantage =
        nextItem !== undefined
          ? item.estimatedNetPaise - nextItem.estimatedNetPaise
          : 0;
      const beatHighestHeadline =
        highestHeadline &&
        highestHeadline.optionId !== item.optionId &&
        highestHeadline.headlinePricePerQuintalPaise >
          item.headlinePricePerQuintalPaise;

      whyRankedHere = beatHighestHeadline
        ? `Highest estimated net payout (${formatINR(item.estimatedNetPaise)}) even though ${highestHeadline.marketName} shows a higher headline price (${formatINR(highestHeadline.headlinePricePerQuintalPaise)}/qtl), because lower costs save more money.`
        : advantage > 0 && nextItem
          ? `Highest estimated net payout (${formatINR(item.estimatedNetPaise)}), ahead of ${nextItem.marketName} by ${formatINR(advantage)} after all listed costs.`
          : `Highest estimated net payout (${formatINR(item.estimatedNetPaise)}) after deducting ${formatINR(item.totalCostsPaise)} in itemised costs.`;
    } else {
      const top = computed[0]!;
      const diff = top.estimatedNetPaise - item.estimatedNetPaise;
      whyRankedHere = `Ranked #${rank}: estimated net payout is ${formatINR(diff)} lower than ${top.marketName} after ${formatINR(item.totalCostsPaise)} in costs.`;
    }

    return {
      ...item,
      rank,
      whyRankedHere,
    };
  });
}
