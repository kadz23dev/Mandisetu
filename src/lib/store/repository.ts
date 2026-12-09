import "server-only";
import crypto from "node:crypto";
import type { Database } from "firebase-admin/database";
import {
  evaluateLotReadiness,
  validatePledgeAllocation,
} from "@/domain/collective-lot";
import { canAcceptBuyerOffer, canTransitionOrderStatus } from "@/domain/orders";
import { reconcileOrderSettlement } from "@/domain/settlement";
import type {
  AuditEvent,
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  BuyerReviewStatus,
  CollectiveLot,
  Commodity,
  FarmerPledge,
  LotPledgeAllocation,
  LotReadinessSummary,
  MarketPriceRecord,
  OrderEvent,
  OrderStatus,
  SalesOrder,
  SettlementDeduction,
  SettlementEntry,
  WeightUnit,
  WeighmentRecord,
} from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { AuthenticatedActor } from "@/lib/security/auth-guard";
import {
  SEED_ALLOCATIONS,
  SEED_AUDIT_EVENTS,
  SEED_BUYER_OFFERS,
  SEED_BUYER_PROFILES,
  SEED_BUYER_REQUIREMENTS,
  SEED_COMMODITIES,
  SEED_LOTS,
  SEED_MARKET_PRICES,
  SEED_ORDER_EVENTS,
  SEED_ORDERS,
  SEED_PLEDGES,
  SEED_SETTLEMENTS,
  SEED_WEIGHMENTS,
} from "./seed-data";

interface MemoryStoreState {
  commodities: Commodity[];
  marketPrices: MarketPriceRecord[];
  pledges: FarmerPledge[];
  lots: CollectiveLot[];
  allocations: LotPledgeAllocation[];
  buyerProfiles: BuyerProfile[];
  buyerRequirements: BuyerRequirement[];
  buyerOffers: BuyerOffer[];
  orders: SalesOrder[];
  orderEvents: OrderEvent[];
  weighments: WeighmentRecord[];
  settlements: SettlementEntry[];
  auditEvents: AuditEvent[];
  initialized: boolean;
}

const globalForStore = globalThis as unknown as {
  __mandisetuStore?: MemoryStoreState;
  __mandisetuLock?: Promise<void>;
  __mandisetuRtdbSeeded?: boolean;
};

function getMemoryStore(): MemoryStoreState {
  if (!globalForStore.__mandisetuStore) {
    globalForStore.__mandisetuStore = {
      commodities: structuredClone(SEED_COMMODITIES),
      marketPrices: structuredClone(SEED_MARKET_PRICES),
      pledges: structuredClone(SEED_PLEDGES),
      lots: structuredClone(SEED_LOTS),
      allocations: structuredClone(SEED_ALLOCATIONS),
      buyerProfiles: structuredClone(SEED_BUYER_PROFILES),
      buyerRequirements: structuredClone(SEED_BUYER_REQUIREMENTS),
      buyerOffers: structuredClone(SEED_BUYER_OFFERS),
      orders: structuredClone(SEED_ORDERS),
      orderEvents: structuredClone(SEED_ORDER_EVENTS),
      weighments: structuredClone(SEED_WEIGHMENTS),
      settlements: structuredClone(SEED_SETTLEMENTS),
      auditEvents: structuredClone(SEED_AUDIT_EVENTS),
      initialized: true,
    };
  }
  return globalForStore.__mandisetuStore;
}

async function withMemoryLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const prev = globalForStore.__mandisetuLock ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((res) => {
    release = res;
  });
  globalForStore.__mandisetuLock = next;
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function resetMemoryStoreForTests() {
  globalForStore.__mandisetuStore = undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function mapById<T>(items: T[], getKey: (item: T) => string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) {
    out[getKey(item)] = item;
  }
  return out;
}

/**
 * Firebase RTDB forbids `undefined` values anywhere in objects.
 */
function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

/**
 * Seeds labelled synthetic pilot data once into an empty Firebase RTDB instance
 * so newly connected projects work out of the box.
 */
async function ensureRtdbSeeded(db: Database): Promise<void> {
  if (globalForStore.__mandisetuRtdbSeeded) return;
  const snap = await db.ref("collective_lots").limitToFirst(1).get();
  if (!snap.exists()) {
    const orderEventsNested: Record<string, Record<string, OrderEvent>> = {};
    for (const ev of SEED_ORDER_EVENTS) {
      orderEventsNested[ev.salesOrderId] = orderEventsNested[ev.salesOrderId] ?? {};
      orderEventsNested[ev.salesOrderId]![ev.id] = ev;
    }
    const weighmentsNested: Record<string, Record<string, WeighmentRecord>> = {};
    for (const w of SEED_WEIGHMENTS) {
      weighmentsNested[w.salesOrderId] = weighmentsNested[w.salesOrderId] ?? {};
      weighmentsNested[w.salesOrderId]![w.id] = w;
    }
    const settlementsNested: Record<string, Record<string, SettlementEntry>> = {};
    for (const s of SEED_SETTLEMENTS) {
      settlementsNested[s.salesOrderId] = settlementsNested[s.salesOrderId] ?? {};
      settlementsNested[s.salesOrderId]![s.id] = s;
    }

    await db.ref().update(
      stripUndefined({
        market_prices: mapById(SEED_MARKET_PRICES, (x) => x.id),
        farmer_pledges: mapById(SEED_PLEDGES, (x) => x.id),
        collective_lots: mapById(SEED_LOTS, (x) => x.id),
        lot_allocations: mapById(SEED_ALLOCATIONS, (x) => x.id),
        buyer_profiles: mapById(SEED_BUYER_PROFILES, (x) => x.orgId),
        buyer_requirements: mapById(SEED_BUYER_REQUIREMENTS, (x) => x.id),
        buyer_offers: mapById(SEED_BUYER_OFFERS, (x) => x.id),
        sales_orders: mapById(SEED_ORDERS, (x) => x.id),
        order_events: orderEventsNested,
        weighments: weighmentsNested,
        settlement_entries: settlementsNested,
        audit_events: mapById(SEED_AUDIT_EVENTS, (x) => x.id),
      })
    );
  }
  globalForStore.__mandisetuRtdbSeeded = true;
}

async function appendAudit(event: Omit<AuditEvent, "id" | "createdAt">): Promise<void> {
  const fullEvent: AuditEvent = {
    ...event,
    id: makeId("aud"),
    createdAt: nowIso(),
  };
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await admin.db.ref(`audit_events/${fullEvent.id}`).set(stripUndefined(fullEvent));
    return;
  }
  getMemoryStore().auditEvents.unshift(fullEvent);
}

export async function listCommodities(): Promise<Commodity[]> {
  return SEED_COMMODITIES;
}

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

  if (actor.role === "admin") return all;
  if (actor.role === "fpo_manager") {
    return all.filter((p) => p.fpoId === (actor.fpoId ?? "fpo-sahyadri"));
  }
  if (actor.role === "farmer") {
    return all.filter((p) => p.farmerUserId === actor.uid);
  }
  return [];
}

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

  return pledge;
}

export async function cancelFarmerPledge(
  actor: AuthenticatedActor,
  pledgeId: string
): Promise<{ ok: true; pledge: FarmerPledge } | { ok: false; status: number; code: string; message: string }> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`farmer_pledges/${pledgeId}`);
    const snap = await ref.get();
    const existing = snap.val() as FarmerPledge | null;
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
    const updated: FarmerPledge = { ...existing, status: "cancelled", updatedAt: nowIso() };
    await ref.set(stripUndefined(updated));
    return { ok: true, pledge: updated };
  }

  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.pledges.findIndex((p) => p.id === pledgeId);
    if (idx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Pledge not found." };
    }
    const existing = store.pledges[idx]!;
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
    const updated: FarmerPledge = { ...existing, status: "cancelled", updatedAt: nowIso() };
    store.pledges[idx] = updated;
    return { ok: true, pledge: updated };
  });
}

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
    if (actor.role === "admin") return true;
    if (actor.role === "fpo_manager") return lot.fpoId === (actor.fpoId ?? "fpo-sahyadri");
    if (actor.role === "farmer") return true;
    return (
      lot.status === "ready" ||
      lot.status === "offered" ||
      lot.status === "matched"
    );
  });

  return visibleLots.map((lot) => {
    const fpoPledges = pledges.filter((p) => p.fpoId === lot.fpoId);
    const readiness = evaluateLotReadiness(lot, fpoPledges, allocations);
    if (actor.role === "buyer") {
      readiness.compatiblePledges = [];
      readiness.excludedPledges = [];
    }
    return { lot, readiness };
  });
}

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
  }
): Promise<CollectiveLot> {
  const fpoId = actor.fpoId ?? "fpo-sahyadri";
  const lot: CollectiveLot = {
    id: makeId("lot"),
    fpoId,
    fpoName: "Sahyadri Krishi Producer Co. (FPO)",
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

  return lot;
}

export async function allocatePledgeToLotAtomic(
  actor: AuthenticatedActor,
  lotId: string,
  pledgeId: string,
  requestedQuantity: number
): Promise<
  | { ok: true; allocation: LotPledgeAllocation; readiness: LotReadinessSummary }
  | { ok: false; status: number; code: string; message: string }
> {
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

    const pledgeRef = db.ref(`farmer_pledges/${pledgeId}`);
    let rejection: { code: string; message: string } | null = null;
    let allocatedInPledgeUnit = 0;

    const txResult = await pledgeRef.transaction((current: FarmerPledge | null) => {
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
      allocatedInPledgeUnit = check.allocatedInPledgeUnit;
      const newAllocated = current.allocatedQuantity + allocatedInPledgeUnit;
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
    const allocation: LotPledgeAllocation = {
      id: makeId("alloc"),
      lotId,
      pledgeId,
      farmerUserId: updatedPledge.farmerUserId,
      farmerAlias: updatedPledge.farmerAlias,
      allocatedQuantity: requestedQuantity,
      unit: lot.unit,
      status: "active",
      allocatedAt: nowIso(),
      allocatedBy: actor.uid,
    };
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
    store.pledges[pledgeIdx] = {
      ...pledge,
      allocatedQuantity: newAllocated,
      status: newAllocated >= pledge.availableQuantity ? "allocated" : "accepted",
      updatedAt: nowIso(),
    };

    const allocation: LotPledgeAllocation = {
      id: makeId("alloc"),
      lotId,
      pledgeId,
      farmerUserId: pledge.farmerUserId,
      farmerAlias: pledge.farmerAlias,
      allocatedQuantity: requestedQuantity,
      unit: lot.unit,
      status: "active",
      allocatedAt: nowIso(),
      allocatedBy: actor.uid,
    };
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

export async function listBuyersAndRequirements(): Promise<{
  profiles: BuyerProfile[];
  requirements: BuyerRequirement[];
  offers: BuyerOffer[];
}> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const [pSnap, rSnap, oSnap] = await Promise.all([
      admin.db.ref("buyer_profiles").get(),
      admin.db.ref("buyer_requirements").get(),
      admin.db.ref("buyer_offers").get(),
    ]);
    return {
      profiles: pSnap.val() ? (Object.values(pSnap.val()) as BuyerProfile[]) : [],
      requirements: rSnap.val() ? (Object.values(rSnap.val()) as BuyerRequirement[]) : [],
      offers: oSnap.val() ? (Object.values(oSnap.val()) as BuyerOffer[]) : [],
    };
  }
  const store = getMemoryStore();
  return {
    profiles: store.buyerProfiles,
    requirements: store.buyerRequirements,
    offers: store.buyerOffers,
  };
}

export async function updateBuyerReviewStatus(
  actor: AuthenticatedActor,
  orgId: string,
  reviewStatus: BuyerReviewStatus,
  reviewNote: string
): Promise<{ ok: true; profile: BuyerProfile } | { ok: false; status: number; code: string; message: string }> {
  if (actor.role !== "admin") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Only platform administrators can change buyer review status.",
    };
  }

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const snap = await admin.db.ref(`buyer_profiles/${orgId}`).get();
    const existing = snap.val() as BuyerProfile | null;
    if (!existing) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Buyer profile not found." };
    }
    const updated: BuyerProfile = {
      ...existing,
      reviewStatus,
      reviewNote,
      reviewedAt: nowIso(),
    };
    await admin.db.ref(`buyer_profiles/${orgId}`).set(stripUndefined(updated));
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      entityType: "buyer_profile",
      entityId: orgId,
      action: "BUYER_REVIEW_UPDATED",
      summary: `Buyer ${orgId} review status changed to ${reviewStatus}.`,
    });
    return { ok: true, profile: updated };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.buyerProfiles.findIndex((b) => b.orgId === orgId);
    if (idx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Buyer profile not found." };
    }
    const updated: BuyerProfile = {
      ...store.buyerProfiles[idx]!,
      reviewStatus,
      reviewNote,
      reviewedAt: nowIso(),
    };
    store.buyerProfiles[idx] = updated;
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      entityType: "buyer_profile",
      entityId: orgId,
      action: "BUYER_REVIEW_UPDATED",
      summary: `Buyer ${orgId} review status changed to ${reviewStatus}.`,
    });
    return { ok: true, profile: updated };
  });
}

export async function createBuyerRequirement(
  actor: AuthenticatedActor,
  input: {
    commodityId: string;
    varietySpec: string;
    acceptedGrades: string[];
    quantityMinQuintal: number;
    quantityTargetQuintal: number;
    deliveryArea: string;
    deliveryWindowStart: string;
    deliveryWindowEnd: string;
    offeredPricePerQuintalPaise?: number;
    terms: string;
    expiresAt: string;
  }
): Promise<BuyerRequirement> {
  const buyerOrgId = actor.buyerOrgId ?? "buyer-freshchain";
  const admin = getFirebaseAdmin();
  let profile: BuyerProfile | undefined;

  if (admin.configured && admin.db) {
    const pSnap = await admin.db.ref(`buyer_profiles/${buyerOrgId}`).get();
    profile = pSnap.val() as BuyerProfile | undefined;
  } else {
    profile = getMemoryStore().buyerProfiles.find((b) => b.orgId === buyerOrgId);
  }

  const req: BuyerRequirement = {
    id: makeId("req"),
    buyerOrgId,
    buyerName: profile?.orgName ?? actor.displayName,
    buyerReviewStatus: profile?.reviewStatus ?? "unreviewed",
    commodityId: input.commodityId,
    varietySpec: input.varietySpec,
    acceptedGrades: input.acceptedGrades,
    quantityMinQuintal: input.quantityMinQuintal,
    quantityTargetQuintal: input.quantityTargetQuintal,
    deliveryArea: input.deliveryArea,
    deliveryWindowStart: input.deliveryWindowStart,
    deliveryWindowEnd: input.deliveryWindowEnd,
    offeredPricePerQuintalPaise: input.offeredPricePerQuintalPaise,
    terms: input.terms,
    expiresAt: input.expiresAt,
    status: "open",
    isDemo: actor.isDemoSession,
  };

  if (admin.configured && admin.db) {
    await admin.db.ref(`buyer_requirements/${req.id}`).set(stripUndefined(req));
  } else {
    getMemoryStore().buyerRequirements.unshift(req);
  }

  return req;
}

export async function submitBuyerOffer(
  actor: AuthenticatedActor,
  lotId: string,
  input: {
    pricePerUnitPaise: number;
    unit: WeightUnit;
    quantity: number;
    qualityTerms: string;
    pickupOrDeliveryTerms: string;
    paymentTerms: string;
    validUntil: string;
  }
): Promise<{ ok: true; offer: BuyerOffer } | { ok: false; status: number; code: string; message: string }> {
  const buyerOrgId = actor.buyerOrgId ?? "buyer-freshchain";
  const admin = getFirebaseAdmin();

  let lot: CollectiveLot | null = null;
  let profile: BuyerProfile | undefined;

  if (admin.configured && admin.db) {
    const [lotSnap, profSnap] = await Promise.all([
      admin.db.ref(`collective_lots/${lotId}`).get(),
      admin.db.ref(`buyer_profiles/${buyerOrgId}`).get(),
    ]);
    lot = lotSnap.val() as CollectiveLot | null;
    profile = profSnap.val() as BuyerProfile | undefined;
  } else {
    const store = getMemoryStore();
    lot = store.lots.find((l) => l.id === lotId) ?? null;
    profile = store.buyerProfiles.find((b) => b.orgId === buyerOrgId);
  }

  if (!lot) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "Collective lot not found." };
  }

  const offer: BuyerOffer = {
    id: makeId("off"),
    buyerOrgId,
    buyerName: profile?.orgName ?? actor.displayName,
    buyerReviewStatus: profile?.reviewStatus ?? "unreviewed",
    lotId,
    pricePerUnitPaise: input.pricePerUnitPaise,
    unit: input.unit,
    quantity: input.quantity,
    qualityTerms: input.qualityTerms,
    pickupOrDeliveryTerms: input.pickupOrDeliveryTerms,
    paymentTerms: input.paymentTerms,
    validUntil: input.validUntil,
    status: "submitted",
    submittedAt: nowIso(),
    isDemo: actor.isDemoSession,
  };

  if (admin.configured && admin.db) {
    await admin.db.ref(`buyer_offers/${offer.id}`).set(stripUndefined(offer));
  } else {
    getMemoryStore().buyerOffers.unshift(offer);
  }

  await appendAudit({
    actorUserId: actor.uid,
    actorRole: actor.role,
    organizationId: buyerOrgId,
    entityType: "buyer_offer",
    entityId: offer.id,
    action: "OFFER_SUBMITTED",
    summary: `Submitted offer ${offer.id} for lot ${lotId} at ${offer.pricePerUnitPaise} paise/${offer.unit}.`,
  });

  return { ok: true, offer };
}

export async function acceptBuyerOfferAtomic(
  actor: AuthenticatedActor,
  offerId: string
): Promise<{ ok: true; order: SalesOrder; offer: BuyerOffer } | { ok: false; status: number; code: string; message: string }> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const offerSnap = await db.ref(`buyer_offers/${offerId}`).get();
    const offer = offerSnap.val() as BuyerOffer | null;
    if (!offer) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    const lotSnap = await db.ref(`collective_lots/${offer.lotId}`).get();
    const lot = lotSnap.val() as CollectiveLot | null;
    if (!lot) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Lot not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || (actor.fpoId ?? "fpo-sahyadri") !== lot.fpoId)) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        message: "Only an authorized FPO manager for this lot can accept buyer offers.",
      };
    }
    const check = canAcceptBuyerOffer(offer);
    if (!check.ok) {
      return { ok: false, status: 409, code: check.code, message: check.message };
    }

    const acceptedOffer: BuyerOffer = { ...offer, status: "accepted" };
    const order: SalesOrder = {
      id: makeId("ord"),
      lotId: lot.id,
      lotTitle: lot.title,
      buyerOfferId: offer.id,
      buyerOrgId: offer.buyerOrgId,
      buyerName: offer.buyerName,
      fpoId: lot.fpoId,
      fpoName: lot.fpoName,
      commodityId: lot.commodityId,
      gradeSummary: lot.acceptedGrades.join(", "),
      status: "offer_accepted",
      acceptedQuantity: offer.quantity,
      unit: offer.unit,
      acceptedPricePaise: offer.pricePerUnitPaise,
      currency: "INR",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      isDemo: actor.isDemoSession,
    };
    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: order.id,
      eventType: "offer_accepted",
      fromStatus: "offer_received",
      toStatus: "offer_accepted",
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: `Accepted buyer offer from ${offer.buyerName}.`,
      createdAt: nowIso(),
    };

    await db.ref().update(
      stripUndefined({
        [`buyer_offers/${offer.id}`]: acceptedOffer,
        [`collective_lots/${lot.id}/status`]: "matched",
        [`collective_lots/${lot.id}/updatedAt`]: nowIso(),
        [`sales_orders/${order.id}`]: order,
        [`order_events/${order.id}/${event.id}`]: event,
      })
    );

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: lot.fpoId,
      entityType: "sales_order",
      entityId: order.id,
      action: "OFFER_ACCEPTED",
      summary: `Accepted offer ${offer.id} creating order ${order.id}.`,
    });

    return { ok: true, order, offer: acceptedOffer };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const offerIdx = store.buyerOffers.findIndex((o) => o.id === offerId);
    if (offerIdx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    const offer = store.buyerOffers[offerIdx]!;
    const lot = store.lots.find((l) => l.id === offer.lotId);
    if (!lot) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Lot not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || actor.fpoId !== lot.fpoId)) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        message: "Only an authorized FPO manager for this lot can accept buyer offers.",
      };
    }

    const check = canAcceptBuyerOffer(offer);
    if (!check.ok) {
      return { ok: false, status: 409, code: check.code, message: check.message };
    }

    const acceptedOffer: BuyerOffer = { ...offer, status: "accepted" };
    store.buyerOffers[offerIdx] = acceptedOffer;
    lot.status = "matched";
    lot.updatedAt = nowIso();

    const order: SalesOrder = {
      id: makeId("ord"),
      lotId: lot.id,
      lotTitle: lot.title,
      buyerOfferId: offer.id,
      buyerOrgId: offer.buyerOrgId,
      buyerName: offer.buyerName,
      fpoId: lot.fpoId,
      fpoName: lot.fpoName,
      commodityId: lot.commodityId,
      gradeSummary: lot.acceptedGrades.join(", "),
      status: "offer_accepted",
      acceptedQuantity: offer.quantity,
      unit: offer.unit,
      acceptedPricePaise: offer.pricePerUnitPaise,
      currency: "INR",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      isDemo: actor.isDemoSession,
    };
    store.orders.unshift(order);

    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: order.id,
      eventType: "offer_accepted",
      fromStatus: "offer_received",
      toStatus: "offer_accepted",
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: `Accepted buyer offer from ${offer.buyerName}.`,
      createdAt: nowIso(),
    };
    store.orderEvents.push(event);

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: lot.fpoId,
      entityType: "sales_order",
      entityId: order.id,
      action: "OFFER_ACCEPTED",
      summary: `Accepted offer ${offer.id} creating order ${order.id}.`,
    });

    return { ok: true, order, offer: acceptedOffer };
  });
}

function flattenNestedMap<T>(raw: Record<string, Record<string, T>> | null): T[] {
  if (!raw) return [];
  const out: T[] = [];
  for (const group of Object.values(raw)) {
    if (group && typeof group === "object") {
      out.push(...Object.values(group));
    }
  }
  return out;
}

export async function listOrdersWorkspace(actor: AuthenticatedActor): Promise<{
  orders: SalesOrder[];
  events: OrderEvent[];
  weighments: WeighmentRecord[];
  settlements: SettlementEntry[];
}> {
  const admin = getFirebaseAdmin();
  let orders: SalesOrder[];
  let allEvents: OrderEvent[];
  let allWeighments: WeighmentRecord[];
  let allSettlements: SettlementEntry[];

  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const [ordSnap, evtSnap, wghSnap, stlSnap] = await Promise.all([
      admin.db.ref("sales_orders").get(),
      admin.db.ref("order_events").get(),
      admin.db.ref("weighments").get(),
      admin.db.ref("settlement_entries").get(),
    ]);
    orders = ordSnap.val() ? (Object.values(ordSnap.val()) as SalesOrder[]) : [];
    allEvents = flattenNestedMap<OrderEvent>(evtSnap.val());
    allWeighments = flattenNestedMap<WeighmentRecord>(wghSnap.val());
    allSettlements = flattenNestedMap<SettlementEntry>(stlSnap.val());
  } else {
    const store = getMemoryStore();
    orders = store.orders;
    allEvents = store.orderEvents;
    allWeighments = store.weighments;
    allSettlements = store.settlements;
  }

  const visibleOrders = orders
    .filter((o) => {
      if (actor.role === "admin") return true;
      if (actor.role === "fpo_manager") return o.fpoId === (actor.fpoId ?? "fpo-sahyadri");
      if (actor.role === "buyer") return o.buyerOrgId === (actor.buyerOrgId ?? "buyer-freshchain");
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const orderIds = new Set(visibleOrders.map((o) => o.id));
  return {
    orders: visibleOrders,
    events: allEvents
      .filter((e) => orderIds.has(e.salesOrderId))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    weighments: allWeighments.filter((w) => orderIds.has(w.salesOrderId)),
    settlements: allSettlements.filter(
      (s) =>
        orderIds.has(s.salesOrderId) &&
        (actor.role !== "farmer" ||
          s.farmerUserId === actor.uid ||
          s.farmerUserId === "demo-farmer-1")
    ),
  };
}

export async function transitionOrderStatus(
  actor: AuthenticatedActor,
  orderId: string,
  toStatus: OrderStatus,
  note: string,
  evidenceReference?: string
): Promise<{ ok: true; order: SalesOrder; event: OrderEvent } | { ok: false; status: number; code: string; message: string }> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const ordSnap = await db.ref(`sales_orders/${orderId}`).get();
    const order = ordSnap.val() as SalesOrder | null;
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Sales order not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || (actor.fpoId ?? "fpo-sahyadri") !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can advance order status." };
    }
    if (!canTransitionOrderStatus(order.status, toStatus)) {
      return {
        ok: false,
        status: 409,
        code: "INVALID_TRANSITION",
        message: `Cannot transition order from "${order.status}" to "${toStatus}".`,
      };
    }

    const fromStatus = order.status;
    const updated: SalesOrder = { ...order, status: toStatus, updatedAt: nowIso() };
    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: orderId,
      eventType: toStatus,
      fromStatus,
      toStatus,
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: note,
      evidenceReference,
      createdAt: nowIso(),
    };

    await db.ref().update(
      stripUndefined({
        [`sales_orders/${orderId}`]: updated,
        [`order_events/${orderId}/${event.id}`]: event,
      })
    );

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "sales_order",
      entityId: orderId,
      action: "ORDER_STATUS_CHANGED",
      summary: `Order ${orderId} moved ${fromStatus} -> ${toStatus}.`,
    });

    return { ok: true, order: updated, event };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Sales order not found." };
    }
    const order = store.orders[idx]!;
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || actor.fpoId !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can advance order status." };
    }

    if (!canTransitionOrderStatus(order.status, toStatus)) {
      return {
        ok: false,
        status: 409,
        code: "INVALID_TRANSITION",
        message: `Cannot transition order from "${order.status}" to "${toStatus}".`,
      };
    }

    const fromStatus = order.status;
    const updated: SalesOrder = { ...order, status: toStatus, updatedAt: nowIso() };
    store.orders[idx] = updated;

    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: orderId,
      eventType: toStatus,
      fromStatus,
      toStatus,
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: note,
      evidenceReference,
      createdAt: nowIso(),
    };
    store.orderEvents.push(event);

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "sales_order",
      entityId: orderId,
      action: "ORDER_STATUS_CHANGED",
      summary: `Order ${orderId} moved ${fromStatus} -> ${toStatus}.`,
    });

    return { ok: true, order: updated, event };
  });
}

export async function recordOrderWeighment(
  actor: AuthenticatedActor,
  orderId: string,
  records: Array<{
    pledgeId: string;
    farmerUserId: string;
    farmerAlias: string;
    grossQuantityQuintal: number;
    tareQuantityQuintal: number;
    gradeResult: string;
  }>
): Promise<{ ok: true; weighments: WeighmentRecord[] } | { ok: false; status: number; code: string; message: string }> {
  const buildRecords = (): WeighmentRecord[] =>
    records.map((r) => {
      const net = Math.round((r.grossQuantityQuintal - r.tareQuantityQuintal) * 1000) / 1000;
      if (net <= 0) {
        throw new Error("Net weighed quantity must be positive");
      }
      return {
        id: makeId("wgh"),
        salesOrderId: orderId,
        pledgeId: r.pledgeId,
        farmerUserId: r.farmerUserId,
        farmerAlias: r.farmerAlias,
        grossQuantityQuintal: r.grossQuantityQuintal,
        tareQuantityQuintal: r.tareQuantityQuintal,
        netQuantityQuintal: net,
        gradeResult: r.gradeResult,
        recordedBy: actor.uid,
        recordedAt: nowIso(),
      };
    });

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const ordSnap = await db.ref(`sales_orders/${orderId}`).get();
    const order = ordSnap.val() as SalesOrder | null;
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Order not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || (actor.fpoId ?? "fpo-sahyadri") !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record weighments." };
    }
    const created = buildRecords();
    await db.ref(`weighments/${orderId}`).update(stripUndefined(mapById(created, (w) => w.id)));
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "weighment",
      entityId: orderId,
      action: "WEIGHMENT_RECORDED",
      summary: `Recorded ${created.length} weighment slip(s) for order ${orderId}.`,
    });
    return { ok: true, weighments: created };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Order not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || actor.fpoId !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record weighments." };
    }

    const created = buildRecords();
    store.weighments.push(...created);
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "weighment",
      entityId: orderId,
      action: "WEIGHMENT_RECORDED",
      summary: `Recorded ${created.length} weighment slip(s) for order ${orderId}.`,
    });
    return { ok: true, weighments: created };
  });
}

export async function recordOrderSettlement(
  actor: AuthenticatedActor,
  orderId: string,
  input: {
    pooledCostsPaise: number;
    buyerDeductions: SettlementDeduction[];
    paymentStatus: SettlementEntry["paymentStatus"];
    paymentReference?: string;
  }
): Promise<{ ok: true; entries: SettlementEntry[] } | { ok: false; status: number; code: string; message: string }> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const [ordSnap, stlSnap, wghSnap, allocSnap] = await Promise.all([
      db.ref(`sales_orders/${orderId}`).get(),
      db.ref(`settlement_entries/${orderId}`).get(),
      db.ref(`weighments/${orderId}`).get(),
      db.ref("lot_allocations").get(),
    ]);
    const order = ordSnap.val() as SalesOrder | null;
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Order not found." };
    }
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || (actor.fpoId ?? "fpo-sahyadri") !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record settlement." };
    }
    if (stlSnap.exists()) {
      return {
        ok: false,
        status: 409,
        code: "DUPLICATE_SETTLEMENT",
        message: "Settlement already recorded for this order. Create an explicit adjustment event instead of overwriting.",
      };
    }

    let orderWeighments = wghSnap.val()
      ? (Object.values(wghSnap.val()) as WeighmentRecord[])
      : [];
    if (orderWeighments.length === 0) {
      const allAllocs = allocSnap.val()
        ? (Object.values(allocSnap.val()) as LotPledgeAllocation[])
        : [];
      const allocs = allAllocs.filter(
        (a) => a.lotId === order.lotId && a.status === "active"
      );
      if (allocs.length === 0) {
        return {
          ok: false,
          status: 409,
          code: "WEIGHMENT_REQUIRED",
          message: "Record actual weighment before generating settlement.",
        };
      }
      orderWeighments = allocs.map((a) => ({
        id: makeId("wgh-auto"),
        salesOrderId: orderId,
        pledgeId: a.pledgeId,
        farmerUserId: a.farmerUserId,
        farmerAlias: a.farmerAlias,
        grossQuantityQuintal: a.allocatedQuantity,
        tareQuantityQuintal: 0,
        netQuantityQuintal: a.allocatedQuantity,
        gradeResult: order.gradeSummary,
        recordedBy: actor.uid,
        recordedAt: nowIso(),
      }));
    }

    const summary = reconcileOrderSettlement({
      salesOrderId: orderId,
      acceptedPricePerQuintalPaise: order.acceptedPricePaise,
      weighments: orderWeighments,
      pooledCostsPaise: input.pooledCostsPaise,
      buyerDeductions: input.buyerDeductions,
      recordedBy: actor.uid,
      recordedAt: nowIso(),
      paymentReference: input.paymentReference,
      paymentStatus: input.paymentStatus,
    });

    const nextStatus: OrderStatus =
      input.paymentStatus === "recorded_paid"
        ? "settled"
        : input.paymentStatus === "recorded_partial"
          ? "partially_settled"
          : "settlement_pending";
    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: orderId,
      eventType: nextStatus,
      fromStatus: order.status,
      toStatus: nextStatus,
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: `Reconciled settlement across ${summary.entries.length} farmer(s). Informational reference: ${input.paymentReference ?? "pending"}.`,
      evidenceReference: input.paymentReference,
      createdAt: nowIso(),
    };

    await db.ref().update(
      stripUndefined({
        [`settlement_entries/${orderId}`]: mapById(summary.entries, (e) => e.id),
        [`sales_orders/${orderId}`]: { ...order, status: nextStatus, updatedAt: nowIso() },
        [`order_events/${orderId}/${event.id}`]: event,
      })
    );

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "settlement",
      entityId: orderId,
      action: "SETTLEMENT_RECONCILED",
      summary: `Reconciled ₹${(summary.totalNetPayablePaise / 100).toFixed(2)} across ${summary.entries.length} farmer(s).`,
    });

    return { ok: true, entries: summary.entries };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const orderIdx = store.orders.findIndex((o) => o.id === orderId);
    if (orderIdx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Order not found." };
    }
    const order = store.orders[orderIdx]!;
    if (actor.role !== "admin" && (actor.role !== "fpo_manager" || actor.fpoId !== order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record settlement." };
    }

    const alreadySettled = store.settlements.some((s) => s.salesOrderId === orderId);
    if (alreadySettled) {
      return {
        ok: false,
        status: 409,
        code: "DUPLICATE_SETTLEMENT",
        message: "Settlement already recorded for this order. Create an explicit adjustment event instead of overwriting.",
      };
    }

    let orderWeighments = store.weighments.filter((w) => w.salesOrderId === orderId);
    if (orderWeighments.length === 0) {
      const allocs = store.allocations.filter(
        (a) => a.lotId === order.lotId && a.status === "active"
      );
      if (allocs.length === 0) {
        return {
          ok: false,
          status: 409,
          code: "WEIGHMENT_REQUIRED",
          message: "Record actual weighment before generating settlement.",
        };
      }
      orderWeighments = allocs.map((a) => ({
        id: makeId("wgh-auto"),
        salesOrderId: orderId,
        pledgeId: a.pledgeId,
        farmerUserId: a.farmerUserId,
        farmerAlias: a.farmerAlias,
        grossQuantityQuintal: a.allocatedQuantity,
        tareQuantityQuintal: 0,
        netQuantityQuintal: a.allocatedQuantity,
        gradeResult: order.gradeSummary,
        recordedBy: actor.uid,
        recordedAt: nowIso(),
      }));
    }

    const summary = reconcileOrderSettlement({
      salesOrderId: orderId,
      acceptedPricePerQuintalPaise: order.acceptedPricePaise,
      weighments: orderWeighments,
      pooledCostsPaise: input.pooledCostsPaise,
      buyerDeductions: input.buyerDeductions,
      recordedBy: actor.uid,
      recordedAt: nowIso(),
      paymentReference: input.paymentReference,
      paymentStatus: input.paymentStatus,
    });

    store.settlements.push(...summary.entries);
    const nextStatus: OrderStatus =
      input.paymentStatus === "recorded_paid"
        ? "settled"
        : input.paymentStatus === "recorded_partial"
          ? "partially_settled"
          : "settlement_pending";
    store.orders[orderIdx] = { ...order, status: nextStatus, updatedAt: nowIso() };
    store.orderEvents.push({
      id: makeId("evt"),
      salesOrderId: orderId,
      eventType: nextStatus,
      fromStatus: order.status,
      toStatus: nextStatus,
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: `Reconciled settlement across ${summary.entries.length} farmer(s). Informational reference: ${input.paymentReference ?? "pending"}.`,
      evidenceReference: input.paymentReference,
      createdAt: nowIso(),
    });

    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: order.fpoId,
      entityType: "settlement",
      entityId: orderId,
      action: "SETTLEMENT_RECONCILED",
      summary: `Reconciled ₹${(summary.totalNetPayablePaise / 100).toFixed(2)} across ${summary.entries.length} farmer(s).`,
    });

    return { ok: true, entries: summary.entries };
  });
}

export async function listAuditEvents(actor: AuthenticatedActor): Promise<AuditEvent[]> {
  if (actor.role !== "admin" && actor.role !== "fpo_manager") return [];
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const snap = await admin.db.ref("audit_events").limitToLast(50).get();
    const list = snap.val() ? (Object.values(snap.val()) as AuditEvent[]) : [];
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return getMemoryStore().auditEvents.slice(0, 50);
}
