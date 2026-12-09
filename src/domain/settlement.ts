import {
  allocateProportionalPaise,
  multiplyPaiseByQuantity,
} from "./money";
import type {
  SettlementDeduction,
  SettlementEntry,
  WeighmentRecord,
} from "./types";

export interface SettlementReconciliationInput {
  salesOrderId: string;
  acceptedPricePerQuintalPaise: number;
  weighments: WeighmentRecord[];
  pooledCostsPaise: number;
  buyerDeductions: SettlementDeduction[];
  recordedBy: string;
  recordedAt: string;
  paymentReference?: string;
  paymentStatus?: SettlementEntry["paymentStatus"];
}

export interface SettlementSummary {
  totalWeighedNetQuintal: number;
  totalGrossPaise: number;
  totalDeductionsPaise: number;
  totalPooledCostsPaise: number;
  totalNetPayablePaise: number;
  entries: SettlementEntry[];
}

/**
 * Reconciles actual weighments, quality/logistics deductions, and pooled FPO costs
 * into exact farmer-level integer-paise settlement entries using Hamilton proportional allocation.
 * Never overwrites estimates silently — actual weighment and deductions are recorded separately.
 *
 * Complexity:
 * - Settlement distribution (`reconcileOrderSettlement`): O(W log W + D) time for Hamilton largest-remainder
 *   sorting across W farmer weighments and D deductions; O(W + D) space. Exact paise sum invariant guaranteed.
 */
export function reconcileOrderSettlement(
  input: SettlementReconciliationInput
): SettlementSummary {
  if (input.weighments.length === 0) {
    throw new Error("At least one weighment record is required for settlement");
  }
  if (input.acceptedPricePerQuintalPaise <= 0) {
    throw new Error("Accepted price per quintal must be positive");
  }
  if (input.pooledCostsPaise < 0) {
    throw new Error("Pooled costs cannot be negative");
  }

  for (const d of input.buyerDeductions) {
    if (!Number.isFinite(d.amountPaise) || d.amountPaise < 0) {
      throw new Error(`Deduction "${d.label}" cannot be negative`);
    }
  }

  // Group weighments by farmer
  const byFarmer = new Map<
    string,
    { farmerUserId: string; farmerAlias: string; netQuintal: number }
  >();

  for (const w of input.weighments) {
    if (w.netQuantityQuintal <= 0) {
      throw new Error(`Weighment ${w.id} has non-positive net quantity`);
    }
    const existing = byFarmer.get(w.farmerUserId);
    if (existing) {
      existing.netQuintal = Math.round((existing.netQuintal + w.netQuantityQuintal) * 1000) / 1000;
    } else {
      byFarmer.set(w.farmerUserId, {
        farmerUserId: w.farmerUserId,
        farmerAlias: w.farmerAlias,
        netQuintal: w.netQuantityQuintal,
      });
    }
  }

  const farmers = Array.from(byFarmer.values());
  const weights = farmers.map((f) => f.netQuintal);
  const totalWeighedNetQuintal =
    Math.round(weights.reduce((acc, w) => acc + w, 0) * 1000) / 1000;

  const farmerGrossList = farmers.map((f) =>
    multiplyPaiseByQuantity(input.acceptedPricePerQuintalPaise, f.netQuintal)
  );
  const totalGrossPaise = farmerGrossList.reduce((acc, g) => acc + g, 0);

  const totalDeductionsPaise = input.buyerDeductions.reduce(
    (acc, d) => acc + Math.round(d.amountPaise),
    0
  );

  // Allocate pooled costs + buyer deductions proportionally by actual weighed net weight
  const allocatedCosts = allocateProportionalPaise(input.pooledCostsPaise, weights);
  const allocatedDeductionTotals = allocateProportionalPaise(
    totalDeductionsPaise,
    weights
  );

  const entries: SettlementEntry[] = farmers.map((farmer, idx) => {
    const grossAmountPaise = farmerGrossList[idx] ?? 0;
    const allocatedCostsPaise = allocatedCosts[idx] ?? 0;
    const farmerDeductionPaise = allocatedDeductionTotals[idx] ?? 0;

    const deductions: SettlementDeduction[] =
      farmerDeductionPaise > 0
        ? [
            {
              label:
                input.buyerDeductions.map((d) => d.label).join(", ") ||
                "Quality/weighment deduction",
              amountPaise: farmerDeductionPaise,
            },
          ]
        : [];

    const netPayablePaise = Math.max(
      0,
      grossAmountPaise - allocatedCostsPaise - farmerDeductionPaise
    );

    return {
      id: `stl_${input.salesOrderId}_${farmer.farmerUserId}`,
      salesOrderId: input.salesOrderId,
      farmerUserId: farmer.farmerUserId,
      farmerAlias: farmer.farmerAlias,
      weighedNetQuintal: farmer.netQuintal,
      grossAmountPaise,
      deductions,
      allocatedCostsPaise,
      netPayablePaise,
      currency: "INR",
      paymentStatus: input.paymentStatus ?? "pending",
      paymentReference: input.paymentReference,
      recordedBy: input.recordedBy,
      recordedAt: input.recordedAt,
      isInformationalOnly: true,
    };
  });

  const totalNetPayablePaise = entries.reduce(
    (acc, e) => acc + e.netPayablePaise,
    0
  );

  return {
    totalWeighedNetQuintal,
    totalGrossPaise,
    totalDeductionsPaise,
    totalPooledCostsPaise: input.pooledCostsPaise,
    totalNetPayablePaise,
    entries,
  };
}
