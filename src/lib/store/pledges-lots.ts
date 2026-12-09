import "server-only";
import {
  evaluateLotReadiness,
  validatePledgeAllocation,
} from "@/domain/collective-lot";
import type {
  CollectiveLot,
  Commodity,
  FarmerPledge,
  LotPledgeAllocation,
  LotReadinessSummary,
  MarketPriceRecord,
  WeightUnit,
} from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { publishRealtimeEvents } from "@/lib/realtime/publisher";
import type { AuthenticatedActor } from "@/lib/security/auth-guard";
import {
  appendAudit,
  getMemoryStore,
  makeId,
  nowIso,
  stripUndefined,
  withMemoryLock,
} from "./memory-store";
import { ensureRtdbSeeded } from "./rtdb-seed";
import { SEED_COMMODITIES } from "./seed-data";

export type RepoResult<T> =
  | ({ ok: true } & T)
  | { ok: false; status: number; code: string; message: string };

/** Lists supported agricultural commodities. */
export async function listCommodities(): Promise<Commodity[]> {
  return SEED_COMMODITIES;
}

/** Fetches market price records from RTDB (if configured) or demo sandbox store. */
export async function listMarketPricesFromStore(): Promise<MarketPriceRecord[]> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const snap = await admin.db.ref("market_prices").get();
    const val = snap.val() as Record<string, MarketPriceRecord> | null;
    if (val && Object.keys(val).length > 0) {
      return Object.values(val);
    }
  }
  return getMemoryStore().marketPrices;
}

/** Returns role-isolated farmer pledges (never exposed to buyers). */
export async function listFarmerPledges(
  actor: AuthenticatedActor
): Promise<FarmerPledge[]> {
  const admin = getFirebaseAdmin();
  let all: FarmerPledge[];
  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const snap = await admin.db.ref("farmer_pledges").get();
    all = snap.val() ? (Object.values(snap.val()) as FarmerPledge[]) : [];
  } else {
    all = getMemoryStore().pledges;
  }

  if (actor.role === "admin" && actor.approvalStatus === "active") return all;
  if (actor.role === "fpo_manager") {
    if (actor.approvalStatus !== "active" || !actor.fpoId) return [];
    return all.filter((p) => p.fpoId === actor.fpoId);
  }
  if (actor.role === "farmer" && actor.approvalStatus === "active") {
    return all.filter((p) => p.farmerUserId === actor.uid);
  }
  return [];
}

/** Persists a new farmer produce pledge and writes an audit record. */
export async function createFarmerPledge(
  actor: AuthenticatedActor,
  input: {
    fpoId: string;
    commodityId: string;
    variety: string;
    grade: string;
    availableQuantity: number;
    unit: WeightUnit;
    harvestFrom: string;
    harvestTo: string;
    pickupArea: string;
    pickupRadiusKm?: number;
    qualityAcknowledged: boolean;
    idempotencyKey: string;
  }
): Promise<FarmerPledge> {
  const pledge: FarmerPledge = {
    id: makeId("plg"),
    farmerUserId: actor.uid,
    farmerAlias: actor.displayName,
    fpoId: input.fpoId,
    commodityId: input.commodityId,
    variety: input.variety,
    grade: input.grade,
    availableQuantity: input.availableQuantity,
    allocatedQuantity: 0,
    unit: input.unit,
    harvestFrom: input.harvestFrom,
    harvestTo: input.harvestTo,
    pickupArea: input.pickupArea,
    pickupRadiusKm: input.pickupRadiusKm,
    qualityAcknowledged: input.qualityAcknowledged,
    status: "submitted",
    idempotencyKey: input.idempotencyKey,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    await admin.db.ref(`farmer_pledges/${pledge.id}`).set(stripUndefined(pledge));
  } else {
    await withMemoryLock(() => {
      getMemoryStore().pledges.unshift(pledge);
    });
  }

  await appendAudit({
    actorUserId: actor.uid,
    actorRole: actor.role,
    organizationId: input.fpoId,
    entityType: "farmer_pledge",
    entityId: pledge.id,
    action: "PLEDGE_CREATED",
    summary: `Pledged ${pledge.availableQuantity} ${pledge.unit} of ${pledge.commodityId} (${pledge.grade}).`,
  });
  await publishRealtimeEvents({
    userIds: [actor.uid],
    fpoIds: [input.fpoId],
    event: {
      type: "PLEDGE_CREATED",
      entityType: "pledge",
      entityId: pledge.id,
      actorRole: actor.role,
      title: "New produce pledge submitted",
      message: `${pledge.availableQuantity} ${pledge.unit} of ${pledge.commodityId} (${pledge.grade}) pledged.`,
      href: "/fpo#pledges",
      commodityId: pledge.commodityId,
    },
  });
  return pledge;
}

function validateCancelEligibility(
  actor: AuthenticatedActor,
  existing: FarmerPledge | null
): RepoResult<{ pledge: FarmerPledge }> {
  if (!existing) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "Pledge not found." };
  }
  if (existing.farmerUserId !== actor.uid && actor.role !== "admin") {
    return { ok: false, status: 403, code: "FORBIDDEN", message: "Cannot cancel another farmer's pledge." };
  }
  if (existing.allocatedQuantity > 0) {
    return {
      ok: false,
      status: 409,
      code: "CONFLICT",
      message: "Cannot cancel a pledge that already has active FPO lot allocations.",
    };
  }
  return {
    ok: true,
    pledge: { ...existing, status: "cancelled", updatedAt: nowIso() },
  };
}

/** Cancels an unallocated pledge if owned by the requesting farmer or an admin. */
export async function cancelFarmerPledge(
  actor: AuthenticatedActor,
  pledgeId: string
): Promise<RepoResult<{ pledge: FarmerPledge }>> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`farmer_pledges/${pledgeId}`);
    const snap = await ref.get();
    const check = validateCancelEligibility(actor, snap.val() as FarmerPledge | null);
    if (!check.ok) return check;
    await ref.set(stripUndefined(check.pledge));
    await publishRealtimeEvents({
      userIds: [check.pledge.farmerUserId],
      fpoIds: [check.pledge.fpoId],
      event: {
        type: "PLEDGE_CANCELLED",
        entityType: "pledge",
        entityId: pledgeId,
        actorRole: actor.role,
        title: "Pledge cancelled",
        message: `Pledge ${pledgeId} (${check.pledge.commodityId}) was cancelled.`,
        href: "/fpo#pledges",
        commodityId: check.pledge.commodityId,
      },
    });
    return check;
  }

  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.pledges.findIndex((p) => p.id === pledgeId);
    const check = validateCancelEligibility(actor, idx === -1 ? null : store.pledges[idx]!);
    if (!check.ok) return check;
    store.pledges[idx] = check.pledge;
    return check;
  });
}

/** Lists collective lots alongside compatibility and readiness summaries. */
export async function listCollectiveLotsWithReadiness(
  actor: AuthenticatedActor
): Promise<Array<{ lot: CollectiveLot; readiness: LotReadinessSummary }>> {
  const admin = getFirebaseAdmin();
  let lots: CollectiveLot[];
  let pledges: FarmerPledge[];
  let allocations: LotPledgeAllocation[];

  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const [lotsSnap, pledgesSnap, allocSnap] = await Promise.all([
      admin.db.ref("collective_lots").get(),
      admin.db.ref("farmer_pledges").get(),
      admin.db.ref("lot_allocations").get(),
    ]);
    lots = lotsSnap.val() ? (Object.values(lotsSnap.val()) as CollectiveLot[]) : [];
    pledges = pledgesSnap.val() ? (Object.values(pledgesSnap.val()) as FarmerPledge[]) : [];
    allocations = allocSnap.val() ? (Object.values(allocSnap.val()) as LotPledgeAllocation[]) : [];
  } else {
    const store = getMemoryStore();
    lots = store.lots;
    pledges = store.pledges;
    allocations = store.allocations;
  }

  const visibleLots = lots.filter((lot) => {
    if (actor.role === "admin" && actor.approvalStatus === "active") return true;
    if (actor.role === "fpo_manager") {
      return (
        actor.approvalStatus === "active" &&
        Boolean(actor.fpoId) &&
        lot.fpoId === actor.fpoId
      );
    }
    if (actor.role === "farmer" && actor.approvalStatus === "active") {
      return lot.status === "collecting" || lot.status === "ready" || lot.status === "offered";
    }
    if (actor.role === "buyer" && actor.approvalStatus === "active") {
      return lot.status === "ready" || lot.status === "offered" || lot.status === "matched";
    }
    return false;
  });

  // Pre-group pledges by fpoId and allocations by lotId in O(P + A) single pass
  const pledgesByFpo = new Map<string, FarmerPledge[]>();
  for (const p of pledges) {
    const list = pledgesByFpo.get(p.fpoId);
    if (list) list.push(p);
    else pledgesByFpo.set(p.fpoId, [p]);
  }

  const allocationsByLot = new Map<string, LotPledgeAllocation[]>();
  for (const a of allocations) {
    const list = allocationsByLot.get(a.lotId);
    if (list) list.push(a);
    else allocationsByLot.set(a.lotId, [a]);
  }

  return visibleLots.map((lot) => {
    const fpoPledges = pledgesByFpo.get(lot.fpoId) ?? [];
    const lotAllocations = allocationsByLot.get(lot.id) ?? [];
    const readiness = evaluateLotReadiness(lot, fpoPledges, lotAllocations);
    if (actor.role === "buyer") {
      readiness.compatiblePledges = [];
      readiness.excludedPledges = [];
    } else if (actor.role === "farmer") {
      readiness.compatiblePledges = readiness.compatiblePledges.filter(
        (ep) => ep.pledge.farmerUserId === actor.uid
      );
      readiness.excludedPledges = readiness.excludedPledges.filter(
        (ep) => ep.pledge.farmerUserId === actor.uid
      );
    }
    return { lot, readiness };
  });
}

/** Creates a new FPO collective lot (requires active assigned FPO Manager or Admin). */
export async function createCollectiveLot(
  actor: AuthenticatedActor,
  input: {
    title: string;
    commodityId: string;
    variety: string;
    acceptedGrades: string[];
    targetQuantity: number;
    unit: WeightUnit;
    harvestWindowStart: string;
    harvestWindowEnd: string;
    pickupArea: string;
    maxPickupRadiusKm: number;
    buyerRequirementId?: string;
    fpoId?: string;
  }
): Promise<CollectiveLot> {
  if (actor.role !== "admin" && (!actor.fpoId || actor.approvalStatus !== "active")) {
    throw new Error("Approved FPO organization membership is required to create collective lots.");
  }
  const fpoId = actor.role === "admin" ? (input.fpoId ?? actor.fpoId ?? "fpo-sahyadri") : actor.fpoId!;
  const lot: CollectiveLot = {
    id: makeId("lot"),
    fpoId,
    fpoName: actor.fpoApplication?.orgName ?? `FPO (${fpoId})`,
    title: input.title,
    commodityId: input.commodityId,
    variety: input.variety,
    acceptedGrades: input.acceptedGrades,
    targetQuantity: input.targetQuantity,
    unit: input.unit,
    harvestWindowStart: input.harvestWindowStart,
    harvestWindowEnd: input.harvestWindowEnd,
    pickupArea: input.pickupArea,
    maxPickupRadiusKm: input.maxPickupRadiusKm,
    status: "collecting",
    buyerRequirementId: input.buyerRequirementId,
    createdBy: actor.uid,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    isDemo: actor.isDemoSession,
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await admin.db.ref(`collective_lots/${lot.id}`).set(stripUndefined(lot));
  } else {
    await withMemoryLock(() => {
      getMemoryStore().lots.unshift(lot);
    });
  }

  await appendAudit({
    actorUserId: actor.uid,
    actorRole: actor.role,
    organizationId: fpoId,
    entityType: "collective_lot",
    entityId: lot.id,
    action: "LOT_CREATED",
    summary: `Created collective lot "${lot.title}" (${lot.targetQuantity} ${lot.unit}).`,
  });
  await publishRealtimeEvents({
    fpoIds: [fpoId],
    event: {
      type: "LOT_CREATED",
      entityType: "lot",
      entityId: lot.id,
      actorRole: actor.role,
      title: "New collective lot created",
      message: `${lot.title} (${lot.targetQuantity} ${lot.unit}) created for ${lot.commodityId}.`,
      href: "/fpo#lots",
      commodityId: lot.commodityId,
      lotId: lot.id,
    },
  });
  return lot;
}

function buildAllocationRecord(
  actor: AuthenticatedActor,
  lot: CollectiveLot,
  pledge: FarmerPledge,
  requestedQuantity: number
): LotPledgeAllocation {
  return {
    id: makeId("alloc"),
    lotId: lot.id,
    pledgeId: pledge.id,
    farmerUserId: pledge.farmerUserId,
    farmerAlias: pledge.farmerAlias,
    allocatedQuantity: requestedQuantity,
    unit: lot.unit,
    status: "active",
    allocatedAt: nowIso(),
    allocatedBy: actor.uid,
  };
}

/**
 * Atomically allocates compatible farmer pledge quantity into an FPO collective lot.
 */
export async function allocatePledgeToLotAtomic(
  actor: AuthenticatedActor,
  lotId: string,
  pledgeId: string,
  requestedQuantity: number
): Promise<RepoResult<{ allocation: LotPledgeAllocation; readiness: LotReadinessSummary }>> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const [lotSnap, allocSnap] = await Promise.all([
      db.ref(`collective_lots/${lotId}`).get(),
      db.ref("lot_allocations").get(),
    ]);
    const lot = lotSnap.val() as CollectiveLot | null;
    if (!lot) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Lot not found." };
    }
    if (actor.role !== "admin" && lot.fpoId !== (actor.fpoId ?? "fpo-sahyadri")) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized for this FPO lot." };
    }
    const allAllocations = allocSnap.val()
      ? (Object.values(allocSnap.val()) as LotPledgeAllocation[])
      : [];

    let rejection: { code: string; message: string } | null = null;
    const txResult = await db
      .ref(`farmer_pledges/${pledgeId}`)
      .transaction((current: FarmerPledge | null) => {
        if (!current) {
          rejection = { code: "NOT_FOUND", message: "Pledge not found." };
          return undefined;
        }
        const check = validatePledgeAllocation(
          lot,
          current,
          requestedQuantity,
          allAllocations.filter((a) => a.lotId === lotId)
        );
        if (!check.ok) {
          rejection = { code: check.code, message: check.message };
          return undefined;
        }
        const newAllocated = current.allocatedQuantity + check.allocatedInPledgeUnit;
        return stripUndefined({
          ...current,
          allocatedQuantity: newAllocated,
          status: newAllocated >= current.availableQuantity ? "allocated" : "accepted",
          updatedAt: nowIso(),
        });
      });

    if (!txResult.committed || rejection) {
      const err = rejection as { code: string; message: string } | null;
      return {
        ok: false,
        status: err?.code === "NOT_FOUND" ? 404 : 409,
        code: err?.code ?? "CONFLICT",
        message: err?.message ?? "Allocation aborted due to concurrent update.",
      };
    }

    const updatedPledge = txResult.snapshot.val() as FarmerPledge;
    const allocation = buildAllocationRecord(actor, lot, updatedPledge, requestedQuantity);
    await db.ref(`lot_allocations/${allocation.id}`).set(stripUndefined(allocation));

    const pledgesSnap = await db.ref("farmer_pledges").get();
    const allPledges = pledgesSnap.val()
      ? (Object.values(pledgesSnap.val()) as FarmerPledge[])
      : [];
    const readiness = evaluateLotReadiness(
      lot,
      allPledges.filter((p) => p.fpoId === lot.fpoId),
      [...allAllocations, allocation]
    );
    if (readiness.isReadyForOffer && lot.status === "collecting") {
      await db.ref(`collective_lots/${lot.id}/status`).set("ready");
    }
    await publishRealtimeEvents({
      userIds: [updatedPledge.farmerUserId],
      fpoIds: [lot.fpoId],
      marketplace: readiness.isReadyForOffer || lot.status === "offered",
      event: {
        type: "LOT_ALLOCATED",
        entityType: "lot",
        entityId: lotId,
        actorRole: actor.role,
        title: "Produce allocated to collective lot",
        message: `${requestedQuantity} ${lot.unit} allocated to ${lot.title} (${readiness.readinessPercent}% ready).`,
        href: "/pledges",
        commodityId: lot.commodityId,
        lotId,
      },
    });
    return { ok: true, allocation, readiness };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const lot = store.lots.find((l) => l.id === lotId);
    if (!lot) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Lot not found." };
    }
    if (actor.role !== "admin" && lot.fpoId !== actor.fpoId) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized for this FPO lot." };
    }
    const pledgeIdx = store.pledges.findIndex((p) => p.id === pledgeId);
    if (pledgeIdx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Pledge not found." };
    }
    const pledge = store.pledges[pledgeIdx]!;
    const check = validatePledgeAllocation(
      lot,
      pledge,
      requestedQuantity,
      store.allocations.filter((a) => a.lotId === lotId)
    );
    if (!check.ok) {
      return { ok: false, status: 409, code: check.code, message: check.message };
    }

    const newAllocated = pledge.allocatedQuantity + check.allocatedInPledgeUnit;
    const updatedPledge: FarmerPledge = {
      ...pledge,
      allocatedQuantity: newAllocated,
      status: newAllocated >= pledge.availableQuantity ? "allocated" : "accepted",
      updatedAt: nowIso(),
    };
    store.pledges[pledgeIdx] = updatedPledge;

    const allocation = buildAllocationRecord(actor, lot, updatedPledge, requestedQuantity);
    store.allocations.push(allocation);

    const readiness = evaluateLotReadiness(
      lot,
      store.pledges.filter((p) => p.fpoId === lot.fpoId),
      store.allocations
    );
    if (readiness.isReadyForOffer && lot.status === "collecting") {
      lot.status = "ready";
      lot.updatedAt = nowIso();
    }

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: lot.fpoId,
      entityType: "lot_allocation",
      entityId: allocation.id,
      action: "PLEDGE_ALLOCATED",
      summary: `Allocated ${requestedQuantity} ${lot.unit} from pledge ${pledgeId} to lot ${lotId}.`,
    });
    return { ok: true, allocation, readiness };
  });
}

/** Allows an approved FPO Manager (own FPO only) or Admin to approve or reject an incoming pledge. */
export async function decideFarmerPledge(
  actor: AuthenticatedActor,
  pledgeId: string,
  decision: "accepted" | "rejected",
  reason?: string
): Promise<RepoResult<{ pledge: FarmerPledge }>> {
  const applyDecision = (existing: FarmerPledge | null): RepoResult<{ pledge: FarmerPledge }> => {
    if (!existing) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Pledge not found." };
    }
    if (
      actor.role !== "admin" &&
      (actor.role !== "fpo_manager" ||
        actor.approvalStatus !== "active" ||
        !actor.fpoId ||
        existing.fpoId !== actor.fpoId)
    ) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized for this FPO pledge." };
    }
    if (decision === "rejected" && existing.allocatedQuantity > 0) {
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message: "Cannot reject a pledge with active lot allocations.",
      };
    }
    return {
      ok: true,
      pledge: { ...existing, status: decision, updatedAt: nowIso() },
    };
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`farmer_pledges/${pledgeId}`);
    const snap = await ref.get();
    const res = applyDecision(snap.val() as FarmerPledge | null);
    if (!res.ok) return res;
    await ref.set(stripUndefined(res.pledge));
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.pledge.fpoId,
      entityType: "farmer_pledge",
      entityId: pledgeId,
      action: decision === "accepted" ? "PLEDGE_APPROVED" : "PLEDGE_REJECTED",
      summary: `${decision.toUpperCase()} pledge ${pledgeId}${reason ? `: ${reason}` : ""}`,
    });
    await publishRealtimeEvents({
      userIds: [res.pledge.farmerUserId],
      fpoIds: [res.pledge.fpoId],
      event: {
        type: "PLEDGE_DECISION",
        entityType: "pledge",
        entityId: pledgeId,
        actorRole: actor.role,
        title: decision === "accepted" ? "FPO accepted your pledge" : "Pledge update from FPO",
        message: `Your ${res.pledge.commodityId} pledge (${res.pledge.availableQuantity} ${res.pledge.unit}) was ${decision}.`,
        href: "/pledges",
        commodityId: res.pledge.commodityId,
      },
    });
    return res;
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.pledges.findIndex((p) => p.id === pledgeId);
    const res = applyDecision(idx === -1 ? null : store.pledges[idx]!);
    if (!res.ok) return res;
    store.pledges[idx] = res.pledge;
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.pledge.fpoId,
      entityType: "farmer_pledge",
      entityId: pledgeId,
      action: decision === "accepted" ? "PLEDGE_APPROVED" : "PLEDGE_REJECTED",
      summary: `${decision.toUpperCase()} pledge ${pledgeId}${reason ? `: ${reason}` : ""}`,
    });
    await publishRealtimeEvents({
      userIds: [res.pledge.farmerUserId],
      fpoIds: [res.pledge.fpoId],
      event: {
        type: "PLEDGE_DECISION",
        entityType: "pledge",
        entityId: pledgeId,
        actorRole: actor.role,
        title: decision === "accepted" ? "FPO accepted your pledge" : "Pledge update from FPO",
        message: `Your ${res.pledge.commodityId} pledge (${res.pledge.availableQuantity} ${res.pledge.unit}) was ${decision}.`,
        href: "/pledges",
        commodityId: res.pledge.commodityId,
      },
    });
    return res;
  });
}

/** Publishes an eligible FPO collective lot to reviewed buyers. */
export async function publishCollectiveLot(
  actor: AuthenticatedActor,
  lotId: string
): Promise<RepoResult<{ lot: CollectiveLot }>> {
  const applyPublish = (existing: CollectiveLot | null): RepoResult<{ lot: CollectiveLot }> => {
    if (!existing) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Collective lot not found." };
    }
    if (
      actor.role !== "admin" &&
      (actor.role !== "fpo_manager" ||
        actor.approvalStatus !== "active" ||
        !actor.fpoId ||
        existing.fpoId !== actor.fpoId)
    ) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized to publish this lot." };
    }
    if (existing.status === "matched" || existing.status === "closed" || existing.status === "cancelled") {
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message: `Lot in status "${existing.status}" cannot be republished.`,
      };
    }
    return {
      ok: true,
      lot: { ...existing, status: "offered", updatedAt: nowIso() },
    };
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`collective_lots/${lotId}`);
    const snap = await ref.get();
    const res = applyPublish(snap.val() as CollectiveLot | null);
    if (!res.ok) return res;
    await ref.set(stripUndefined(res.lot));
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.lot.fpoId,
      entityType: "collective_lot",
      entityId: lotId,
      action: "LOT_PUBLISHED",
      summary: `Published collective lot "${res.lot.title}" to reviewed buyers.`,
    });
    await publishRealtimeEvents({
      fpoIds: [res.lot.fpoId],
      marketplace: true,
      event: {
        type: "LOT_PUBLISHED",
        entityType: "lot",
        entityId: lotId,
        actorRole: actor.role,
        title: "New collective lot published",
        message: `${res.lot.title} (${res.lot.targetQuantity} ${res.lot.unit}) is now open for buyer offers.`,
        href: "/buyers#browse",
        commodityId: res.lot.commodityId,
        lotId,
      },
    });
    return res;
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.lots.findIndex((l) => l.id === lotId);
    const res = applyPublish(idx === -1 ? null : store.lots[idx]!);
    if (!res.ok) return res;
    store.lots[idx] = res.lot;
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.lot.fpoId,
      entityType: "collective_lot",
      entityId: lotId,
      action: "LOT_PUBLISHED",
      summary: `Published collective lot "${res.lot.title}" to reviewed buyers.`,
    });
    await publishRealtimeEvents({
      fpoIds: [res.lot.fpoId],
      marketplace: true,
      event: {
        type: "LOT_PUBLISHED",
        entityType: "lot",
        entityId: lotId,
        actorRole: actor.role,
        title: "New collective lot published",
        message: `${res.lot.title} (${res.lot.targetQuantity} ${res.lot.unit}) is now open for buyer offers.`,
        href: "/buyers#browse",
        commodityId: res.lot.commodityId,
        lotId,
      },
    });
    return res;
  });
}

/** Lists registered/participating farmers for an FPO organization. */
export async function listFpoMembers(
  actor: AuthenticatedActor
): Promise<Array<{ uid: string; displayName: string; district?: string; pledgeCount: number }>> {
  if (
    actor.role !== "admin" &&
    (actor.role !== "fpo_manager" || actor.approvalStatus !== "active" || !actor.fpoId)
  ) {
    return [];
  }
  const pledges = await listFarmerPledges(actor);
  const byMember = new Map<
    string,
    { uid: string; displayName: string; district?: string; pledgeCount: number }
  >();
  for (const p of pledges) {
    const existing = byMember.get(p.farmerUserId);
    if (existing) {
      existing.pledgeCount += 1;
    } else {
      byMember.set(p.farmerUserId, {
        uid: p.farmerUserId,
        displayName: p.farmerAlias,
        district: p.pickupArea,
        pledgeCount: 1,
      });
    }
  }
  return Array.from(byMember.values());
}
