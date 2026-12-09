import { describe, expect, it } from "vitest";
import {
  evaluateLotReadiness,
  evaluatePledgeCompatibility,
  validatePledgeAllocation,
} from "@/domain/collective-lot";
import type {
  CollectiveLot,
  FarmerPledge,
  LotPledgeAllocation,
} from "@/domain/types";

const baseLot: CollectiveLot = {
  id: "lot-1",
  fpoId: "fpo-pune",
  fpoName: "Sahyadri Krishi FPO",
  title: "Pune Grade-A Onion Bulk Lot",
  commodityId: "onion",
  variety: "Red Nasik",
  acceptedGrades: ["Grade A"],
  targetQuantity: 100,
  unit: "quintal",
  harvestWindowStart: "2026-12-05",
  harvestWindowEnd: "2026-12-18",
  pickupArea: "Junnar, Pune",
  maxPickupRadiusKm: 40,
  status: "collecting",
  createdBy: "fpo-mgr-1",
  createdAt: "2026-12-06T10:00:00Z",
  updatedAt: "2026-12-06T10:00:00Z",
  isDemo: true,
};

function makePledge(overrides: Partial<FarmerPledge>): FarmerPledge {
  return {
    id: "p-1",
    farmerUserId: "farmer-1",
    farmerAlias: "Ramesh P.",
    fpoId: "fpo-pune",
    commodityId: "onion",
    variety: "Red Nasik",
    grade: "Grade A",
    availableQuantity: 25,
    allocatedQuantity: 0,
    unit: "quintal",
    harvestFrom: "2026-12-08",
    harvestTo: "2026-12-15",
    pickupArea: "Junnar",
    pickupRadiusKm: 15,
    qualityAcknowledged: true,
    status: "submitted",
    idempotencyKey: "k-1",
    createdAt: "2026-12-07T08:00:00Z",
    updatedAt: "2026-12-07T08:00:00Z",
    ...overrides,
  };
}

describe("Collective Lot Optimizer", () => {
  it("combines three compatible pledges and excludes incompatible grade", () => {
    const p1 = makePledge({ id: "p-1", farmerUserId: "f1", availableQuantity: 30, allocatedQuantity: 30, status: "allocated" });
    const p2 = makePledge({ id: "p-2", farmerUserId: "f2", availableQuantity: 25, allocatedQuantity: 25, status: "allocated" });
    const p3 = makePledge({ id: "p-3", farmerUserId: "f3", availableQuantity: 20, allocatedQuantity: 20, status: "allocated" });
    const badGrade = makePledge({
      id: "p-bad",
      farmerUserId: "f4",
      grade: "Grade C",
      availableQuantity: 40,
    });
    const badWindow = makePledge({
      id: "p-late",
      farmerUserId: "f5",
      harvestFrom: "2026-12-25",
      harvestTo: "2026-12-30",
      availableQuantity: 15,
    });

    const allocations: LotPledgeAllocation[] = [
      { id: "a1", lotId: "lot-1", pledgeId: "p-1", farmerUserId: "f1", farmerAlias: "F1", allocatedQuantity: 30, unit: "quintal", status: "active", allocatedAt: "2026-12-08T10:00:00Z", allocatedBy: "fpo-mgr-1" },
      { id: "a2", lotId: "lot-1", pledgeId: "p-2", farmerUserId: "f2", farmerAlias: "F2", allocatedQuantity: 25, unit: "quintal", status: "active", allocatedAt: "2026-12-08T10:00:00Z", allocatedBy: "fpo-mgr-1" },
      { id: "a3", lotId: "lot-1", pledgeId: "p-3", farmerUserId: "f3", farmerAlias: "F3", allocatedQuantity: 20, unit: "quintal", status: "active", allocatedAt: "2026-12-08T10:00:00Z", allocatedBy: "fpo-mgr-1" },
    ];

    const summary = evaluateLotReadiness(
      baseLot,
      [p1, p2, p3, badGrade, badWindow],
      allocations
    );

    expect(summary.pooledQuantityQuintal).toBe(75);
    expect(summary.shortfallQuintal).toBe(25);
    expect(summary.readinessPercent).toBe(75);
    expect(summary.participantCount).toBe(3);
    expect(summary.isReadyForOffer).toBe(true);
    expect(summary.excludedPledges.map((e) => e.pledge.id)).toContain("p-bad");
    expect(summary.excludedPledges.map((e) => e.pledge.id)).toContain("p-late");
    expect(
      evaluatePledgeCompatibility(baseLot, badGrade).issues[0]?.code
    ).toBe("GRADE_MISMATCH");
  });

  it("prevents over-pledging and double allocation", () => {
    const pledge = makePledge({
      id: "p-1",
      availableQuantity: 12,
      allocatedQuantity: 8,
    });

    const overCheck = validatePledgeAllocation(baseLot, pledge, 6, []);
    expect(overCheck.ok).toBe(false);
    if (!overCheck.ok) {
      expect(overCheck.code).toBe("OVER_PLEDGE_PREVENTED");
    }

    const doubleCheck = validatePledgeAllocation(baseLot, pledge, 4, [
      {
        id: "a-existing",
        lotId: "lot-1",
        pledgeId: "p-1",
        farmerUserId: "farmer-1",
        farmerAlias: "Ramesh P.",
        allocatedQuantity: 8,
        unit: "quintal",
        status: "active",
        allocatedAt: "2026-12-08T10:00:00Z",
        allocatedBy: "fpo-mgr-1",
      },
    ]);
    expect(doubleCheck.ok).toBe(false);
    if (!doubleCheck.ok) {
      expect(doubleCheck.code).toBe("DOUBLE_ALLOCATION");
    }
  });

  it("isolates allocations strictly by lotId when evaluating readiness", () => {
    const allocationsForMultipleLots = [
      {
        id: "a-lot1",
        lotId: "lot-1",
        pledgeId: "p-1",
        farmerUserId: "farmer-1",
        farmerAlias: "Ramesh P.",
        allocatedQuantity: 25,
        unit: "quintal" as const,
        status: "active" as const,
        allocatedAt: "2026-12-08T10:00:00Z",
        allocatedBy: "fpo-mgr-1",
      },
      {
        id: "a-lot2",
        lotId: "lot-other",
        pledgeId: "p-2",
        farmerUserId: "farmer-2",
        farmerAlias: "Suresh K.",
        allocatedQuantity: 60,
        unit: "quintal" as const,
        status: "active" as const,
        allocatedAt: "2026-12-08T10:05:00Z",
        allocatedBy: "fpo-mgr-1",
      },
    ];

    const readiness = evaluateLotReadiness(baseLot, [makePledge({ id: "p-open", availableQuantity: 20 })], allocationsForMultipleLots);
    expect(readiness.pooledQuantityQuintal).toBe(25);
    expect(readiness.shortfallQuintal).toBe(75);
    expect(readiness.compatiblePledges).toHaveLength(1);
  });

  it("supports partial allocation and excludes released pledges cleanly", () => {
    const partialPledge = makePledge({
      id: "p-partial",
      availableQuantity: 20,
      allocatedQuantity: 8,
    });
    const partialCheck = validatePledgeAllocation(baseLot, partialPledge, 7, []);
    expect(partialCheck.ok).toBe(true);
    if (partialCheck.ok) {
      expect(partialCheck.allocatedInPledgeUnit).toBe(7);
    }

    const releasedPledge = makePledge({
      id: "p-released",
      status: "released",
      availableQuantity: 15,
    });
    const readiness = evaluateLotReadiness(baseLot, [partialPledge, releasedPledge], []);
    expect(readiness.compatiblePledges.map((p) => p.pledge.id)).toContain("p-partial");
    expect(readiness.excludedPledges.some((e) => e.pledge.id === "p-released")).toBe(true);
  });
});
