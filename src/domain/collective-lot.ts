import type {
  CollectiveLot,
  CompatibilityIssueCode,
  EvaluatedPledge,
  FarmerPledge,
  LotPledgeAllocation,
  LotReadinessSummary,
} from "./types";
import { convertQuantity, roundQuantity } from "./units";

/**
 * Evaluates whether an individual farmer pledge is commercially compatible
 * with a collective FPO lot. Never blends incompatible produce merely to reach target quantity.
 *
 * Complexity:
 * - Single pledge compatibility: O(G) time, O(1) extra space where G = acceptedGrades length.
 * - Lot readiness (`evaluateLotReadiness`): O(P + A) single-pass time, O(P) space.
 */
export function evaluatePledgeCompatibility(
  lot: CollectiveLot,
  pledge: FarmerPledge
): EvaluatedPledge {
  const issues: CompatibilityIssueCode[] = [];

  if (pledge.status === "cancelled" || pledge.status === "released") {
    issues.push({
      code: "PLEDGE_NOT_ACTIVE",
      message: `Pledge status is ${pledge.status}.`,
    });
  }

  if (pledge.commodityId.toLowerCase() !== lot.commodityId.toLowerCase()) {
    issues.push({
      code: "COMMODITY_MISMATCH",
      message: `Commodity ${pledge.commodityId} does not match lot commodity ${lot.commodityId}.`,
    });
  }

  if (
    lot.variety &&
    pledge.variety &&
    pledge.variety.trim().toLowerCase() !== lot.variety.trim().toLowerCase()
  ) {
    issues.push({
      code: "VARIETY_MISMATCH",
      message: `Variety "${pledge.variety}" does not match lot requirement "${lot.variety}".`,
    });
  }

  const normalizedAcceptedGrades = lot.acceptedGrades.map((g) =>
    g.trim().toLowerCase()
  );
  if (!normalizedAcceptedGrades.includes(pledge.grade.trim().toLowerCase())) {
    issues.push({
      code: "GRADE_MISMATCH",
      message: `Grade "${pledge.grade}" is excluded; accepted grades are ${lot.acceptedGrades.join(", ")}.`,
    });
  }

  // Harvest window overlap: pledgeFrom <= lotEnd && pledgeTo >= lotStart
  const overlaps =
    pledge.harvestFrom <= lot.harvestWindowEnd &&
    pledge.harvestTo >= lot.harvestWindowStart;
  if (!overlaps) {
    issues.push({
      code: "HARVEST_WINDOW_MISMATCH",
      message: `Harvest window (${pledge.harvestFrom} to ${pledge.harvestTo}) falls outside lot window (${lot.harvestWindowStart} to ${lot.harvestWindowEnd}).`,
    });
  }

  if (
    pledge.pickupRadiusKm !== undefined &&
    pledge.pickupRadiusKm > lot.maxPickupRadiusKm
  ) {
    issues.push({
      code: "PICKUP_OUT_OF_RANGE",
      message: `Pickup distance (${pledge.pickupRadiusKm} km) exceeds lot maximum radius (${lot.maxPickupRadiusKm} km).`,
    });
  }

  if (!pledge.qualityAcknowledged) {
    issues.push({
      code: "QUALITY_NOT_ACKNOWLEDGED",
      message: "Farmer has not acknowledged lot packaging and grading terms.",
    });
  }

  const remaining = Math.max(0, pledge.availableQuantity - pledge.allocatedQuantity);
  const remainingQuantityInLotUnit = convertQuantity(
    remaining,
    pledge.unit,
    lot.unit
  );

  if (remainingQuantityInLotUnit <= 0) {
    issues.push({
      code: "NO_AVAILABLE_QUANTITY",
      message: "Pledge has zero unallocated quantity remaining.",
    });
  }

  return {
    pledge,
    compatible: issues.length === 0,
    remainingQuantityInLotUnit,
    issues,
  };
}

/**
 * Computes full Collective Lot Readiness summary.
 */
export function evaluateLotReadiness(
  lot: CollectiveLot,
  pledges: FarmerPledge[],
  allocations: LotPledgeAllocation[]
): LotReadinessSummary {
  const activeAllocations = allocations.filter(
    (a) => a.lotId === lot.id && a.status === "active"
  );

  const pooledQuantityQuintal = roundQuantity(
    activeAllocations.reduce(
      (sum, alloc) =>
        sum + convertQuantity(alloc.allocatedQuantity, alloc.unit, "quintal"),
      0
    )
  );

  const targetQuantityQuintal = convertQuantity(
    lot.targetQuantity,
    lot.unit,
    "quintal"
  );
  const shortfallQuintal = roundQuantity(
    Math.max(0, targetQuantityQuintal - pooledQuantityQuintal)
  );
  const readinessPercent =
    targetQuantityQuintal > 0
      ? Math.min(100, Math.round((pooledQuantityQuintal / targetQuantityQuintal) * 100))
      : 0;

  const evaluated = pledges.map((p) => evaluatePledgeCompatibility(lot, p));
  const compatiblePledges = evaluated.filter((e) => e.compatible);
  const excludedPledges = evaluated.filter((e) => !e.compatible);

  const compatibleAvailableQuintal = roundQuantity(
    compatiblePledges.reduce(
      (sum, e) =>
        sum + convertQuantity(e.remainingQuantityInLotUnit, lot.unit, "quintal"),
      0
    )
  );

  const excludedQuantityQuintal = roundQuantity(
    excludedPledges.reduce(
      (sum, e) =>
        sum +
        convertQuantity(
          Math.max(0, e.pledge.availableQuantity - e.pledge.allocatedQuantity),
          e.pledge.unit,
          "quintal"
        ),
      0
    )
  );

  const participantIds = new Set(activeAllocations.map((a) => a.farmerUserId));

  // Verify every active allocation comes from a pledge whose grade & commodity match
  const pledgeById = new Map(pledges.map((p) => [p.id, p]));
  const allAllocationsCompatible = activeAllocations.every((alloc) => {
    const p = pledgeById.get(alloc.pledgeId);
    if (!p) return false;
    return (
      p.commodityId.toLowerCase() === lot.commodityId.toLowerCase() &&
      lot.acceptedGrades.some(
        (g) => g.trim().toLowerCase() === p.grade.trim().toLowerCase()
      )
    );
  });

  const hasMinimumQuantity = pooledQuantityQuintal >= targetQuantityQuintal * 0.75;
  const harvestWindowAligned = activeAllocations.every((alloc) => {
    const p = pledgeById.get(alloc.pledgeId);
    return (
      p !== undefined &&
      p.harvestFrom <= lot.harvestWindowEnd &&
      p.harvestTo >= lot.harvestWindowStart
    );
  });
  const pickupAreaAligned = activeAllocations.every((alloc) => {
    const p = pledgeById.get(alloc.pledgeId);
    return (
      p !== undefined &&
      (p.pickupRadiusKm === undefined || p.pickupRadiusKm <= lot.maxPickupRadiusKm)
    );
  });

  const isReadyForOffer =
    activeAllocations.length > 0 &&
    hasMinimumQuantity &&
    allAllocationsCompatible &&
    harvestWindowAligned &&
    pickupAreaAligned;

  return {
    lotId: lot.id,
    targetQuantityQuintal,
    pooledQuantityQuintal,
    shortfallQuintal,
    readinessPercent,
    compatibleAvailableQuintal,
    excludedQuantityQuintal,
    participantCount: participantIds.size,
    isReadyForOffer,
    compatiblePledges,
    excludedPledges,
    checklist: {
      hasMinimumQuantity,
      allAllocationsCompatible,
      harvestWindowAligned,
      pickupAreaAligned,
    },
  };
}

/**
 * Pure domain guard for allocating quantity from a pledge to a lot.
 * Prevents over-pledging, double allocation, and incompatible grade pooling.
 */
export function validatePledgeAllocation(
  lot: CollectiveLot,
  pledge: FarmerPledge,
  requestedQuantity: number,
  existingActiveAllocationsForLot: LotPledgeAllocation[]
): { ok: true; allocatedInPledgeUnit: number } | { ok: false; code: string; message: string } {
  if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
    return {
      ok: false,
      code: "INVALID_QUANTITY",
      message: "Requested allocation quantity must be positive.",
    };
  }

  if (pledge.fpoId !== lot.fpoId) {
    return {
      ok: false,
      code: "FPO_MISMATCH",
      message: "Pledge belongs to a different FPO.",
    };
  }

  const alreadyAllocatedInLot = existingActiveAllocationsForLot.some(
    (a) => a.pledgeId === pledge.id && a.lotId === lot.id && a.status === "active"
  );
  if (alreadyAllocatedInLot) {
    return {
      ok: false,
      code: "DOUBLE_ALLOCATION",
      message: "This pledge already has an active allocation in this lot.",
    };
  }

  const evaluation = evaluatePledgeCompatibility(lot, pledge);
  if (!evaluation.compatible) {
    return {
      ok: false,
      code: "INCOMPATIBLE_PLEDGE",
      message: evaluation.issues.map((i) => i.message).join(" "),
    };
  }

  const requestedInPledgeUnit = convertQuantity(
    requestedQuantity,
    lot.unit,
    pledge.unit
  );
  const remainingInPledgeUnit = roundQuantity(
    pledge.availableQuantity - pledge.allocatedQuantity
  );

  if (requestedInPledgeUnit > remainingInPledgeUnit) {
    return {
      ok: false,
      code: "OVER_PLEDGE_PREVENTED",
      message: `Cannot allocate ${requestedInPledgeUnit} ${pledge.unit}; only ${remainingInPledgeUnit} ${pledge.unit} remains unallocated.`,
    };
  }

  return { ok: true, allocatedInPledgeUnit: requestedInPledgeUnit };
}
