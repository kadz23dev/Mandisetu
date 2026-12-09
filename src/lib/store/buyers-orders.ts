import "server-only";
import { canAcceptBuyerOffer, canTransitionOrderStatus } from "@/domain/orders";
import { reconcileOrderSettlement } from "@/domain/settlement";
import type {
  AuditEvent,
  BuyerInquiry,
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  BuyerReviewStatus,
  CollectiveLot,
  LotPledgeAllocation,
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
  appendAudit,
  flattenNestedMap,
  getMemoryStore,
  makeId,
  mapById,
  nowIso,
  stripUndefined,
  withMemoryLock,
} from "./memory-store";
import type { RepoResult } from "./pledges-lots";
import { ensureRtdbSeeded } from "./rtdb-seed";

function isFpoAuthorizedForOrder(
  actor: AuthenticatedActor,
  fpoId: string
): boolean {
  return (
    actor.role === "admin" ||
    (actor.role === "fpo_manager" && (actor.fpoId ?? "fpo-sahyadri") === fpoId)
  );
}

function buildSalesOrderAndEvent(
  actor: AuthenticatedActor,
  lot: CollectiveLot,
  offer: BuyerOffer
): { order: SalesOrder; event: OrderEvent } {
  const ts = nowIso();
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
    createdAt: ts,
    updatedAt: ts,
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
    createdAt: ts,
  };
  return { order, event };
}

function buildWeighmentRecords(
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
): WeighmentRecord[] {
  return records.map((r) => {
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
}

function deriveSettlementArtifacts(
  actor: AuthenticatedActor,
  order: SalesOrder,
  weighments: WeighmentRecord[],
  input: {
    pooledCostsPaise: number;
    buyerDeductions: SettlementDeduction[];
    paymentStatus: SettlementEntry["paymentStatus"];
    paymentReference?: string;
  }
) {
  const ts = nowIso();
  const summary = reconcileOrderSettlement({
    salesOrderId: order.id,
    acceptedPricePerQuintalPaise: order.acceptedPricePaise,
    weighments,
    pooledCostsPaise: input.pooledCostsPaise,
    buyerDeductions: input.buyerDeductions,
    recordedBy: actor.uid,
    recordedAt: ts,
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
    salesOrderId: order.id,
    eventType: nextStatus,
    fromStatus: order.status,
    toStatus: nextStatus,
    actorUserId: actor.uid,
    actorRole: actor.role,
    actorName: actor.displayName,
    eventNote: `Reconciled settlement across ${summary.entries.length} farmer(s). Informational reference: ${input.paymentReference ?? "pending"}.`,
    evidenceReference: input.paymentReference,
    createdAt: ts,
  };

  return { summary, nextStatus, event, updatedAt: ts };
}

/** Lists buyer profiles, purchase requirements, competing offers, and inquiries. */
export async function listBuyersAndRequirements(): Promise<{
  profiles: BuyerProfile[];
  requirements: BuyerRequirement[];
  offers: BuyerOffer[];
  inquiries: BuyerInquiry[];
}> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const [pSnap, rSnap, oSnap, iSnap] = await Promise.all([
      admin.db.ref("buyer_profiles").get(),
      admin.db.ref("buyer_requirements").get(),
      admin.db.ref("buyer_offers").get(),
      admin.db.ref("buyer_inquiries").get(),
    ]);
    return {
      profiles: pSnap.val() ? (Object.values(pSnap.val()) as BuyerProfile[]) : [],
      requirements: rSnap.val() ? (Object.values(rSnap.val()) as BuyerRequirement[]) : [],
      offers: oSnap.val() ? (Object.values(oSnap.val()) as BuyerOffer[]) : [],
      inquiries: iSnap.val() ? (Object.values(iSnap.val()) as BuyerInquiry[]) : [],
    };
  }
  const store = getMemoryStore();
  return {
    profiles: store.buyerProfiles,
    requirements: store.buyerRequirements,
    offers: store.buyerOffers,
    inquiries: store.buyerInquiries,
  };
}

/** Sends a direct buyer connectivity inquiry from a farmer or FPO manager. */
export async function createBuyerInquiry(
  actor: AuthenticatedActor,
  input: {
    buyerOrgId: string;
    commodityId: string;
    quantityQuintal: number;
    message: string;
  }
): Promise<RepoResult<{ inquiry: BuyerInquiry }>> {
  const admin = getFirebaseAdmin();
  let buyerProfile: BuyerProfile | undefined;

  if (admin.configured && admin.db) {
    const snap = await admin.db.ref(`buyer_profiles/${input.buyerOrgId}`).get();
    buyerProfile = snap.val() as BuyerProfile | undefined;
  } else {
    buyerProfile = getMemoryStore().buyerProfiles.find(
      (b) => b.orgId === input.buyerOrgId
    );
  }

  if (!buyerProfile) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "Buyer organization not found." };
  }

  const inquiry: BuyerInquiry = {
    id: makeId("inq"),
    buyerOrgId: buyerProfile.orgId,
    buyerName: buyerProfile.orgName,
    requesterUserId: actor.uid,
    requesterName: actor.displayName,
    requesterRole: actor.role,
    commodityId: input.commodityId,
    quantityQuintal: input.quantityQuintal,
    message: input.message,
    status: "sent",
    createdAt: nowIso(),
  };

  if (admin.configured && admin.db) {
    await admin.db.ref(`buyer_inquiries/${inquiry.id}`).set(stripUndefined(inquiry));
  } else {
    getMemoryStore().buyerInquiries.unshift(inquiry);
  }

  await appendAudit({
    actorUserId: actor.uid,
    actorRole: actor.role,
    organizationId: buyerProfile.orgId,
    entityType: "buyer_inquiry",
    entityId: inquiry.id,
    action: "BUYER_INQUIRY_SENT",
    summary: `Sent inquiry for ${input.quantityQuintal} qtl ${input.commodityId} to ${buyerProfile.orgName}.`,
  });
  return { ok: true, inquiry };
}

/** Updates a buyer's platform review status (admin only). */
export async function updateBuyerReviewStatus(
  actor: AuthenticatedActor,
  orgId: string,
  reviewStatus: BuyerReviewStatus,
  reviewNote: string
): Promise<RepoResult<{ profile: BuyerProfile }>> {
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
    const updated: BuyerProfile = { ...existing, reviewStatus, reviewNote, reviewedAt: nowIso() };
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

/** Publishes a buyer demand requirement. */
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
  const profile =
    admin.configured && admin.db
      ? ((await admin.db.ref(`buyer_profiles/${buyerOrgId}`).get()).val() as BuyerProfile | undefined)
      : getMemoryStore().buyerProfiles.find((b) => b.orgId === buyerOrgId);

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

/** Submits a buyer offer against an eligible collective lot. */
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
): Promise<RepoResult<{ offer: BuyerOffer }>> {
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

/** Accepts a buyer offer atomically and creates the initial sales order + audit event. */
export async function acceptBuyerOfferAtomic(
  actor: AuthenticatedActor,
  offerId: string
): Promise<RepoResult<{ order: SalesOrder; offer: BuyerOffer }>> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const offer = (await db.ref(`buyer_offers/${offerId}`).get()).val() as BuyerOffer | null;
    if (!offer) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    const lot = (await db.ref(`collective_lots/${offer.lotId}`).get()).val() as CollectiveLot | null;
    if (!lot) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Lot not found." };
    }
    if (!isFpoAuthorizedForOrder(actor, lot.fpoId)) {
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
    const { order, event } = buildSalesOrderAndEvent(actor, lot, offer);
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
    if (!isFpoAuthorizedForOrder(actor, lot.fpoId)) {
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

    const { order, event } = buildSalesOrderAndEvent(actor, lot, offer);
    store.orders.unshift(order);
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

/** Fetches sales orders, append-only events, weighments, and farmer settlements. */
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
      if (actor.role === "admin" || actor.role === "farmer") return true;
      if (actor.role === "fpo_manager") return o.fpoId === (actor.fpoId ?? "fpo-sahyadri");
      return o.buyerOrgId === (actor.buyerOrgId ?? "buyer-freshchain");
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

/** Validates and appends an order status transition event. */
export async function transitionOrderStatus(
  actor: AuthenticatedActor,
  orderId: string,
  toStatus: OrderStatus,
  note: string,
  evidenceReference?: string
): Promise<RepoResult<{ order: SalesOrder; event: OrderEvent }>> {
  const applyTransition = (order: SalesOrder | null): RepoResult<{ order: SalesOrder; event: OrderEvent }> => {
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Sales order not found." };
    }
    if (!isFpoAuthorizedForOrder(actor, order.fpoId)) {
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
    const ts = nowIso();
    const updated: SalesOrder = { ...order, status: toStatus, updatedAt: ts };
    const event: OrderEvent = {
      id: makeId("evt"),
      salesOrderId: orderId,
      eventType: toStatus,
      fromStatus: order.status,
      toStatus,
      actorUserId: actor.uid,
      actorRole: actor.role,
      actorName: actor.displayName,
      eventNote: note,
      evidenceReference,
      createdAt: ts,
    };
    return { ok: true, order: updated, event };
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const db = admin.db;
    const order = (await db.ref(`sales_orders/${orderId}`).get()).val() as SalesOrder | null;
    const res = applyTransition(order);
    if (!res.ok) return res;

    await db.ref().update(
      stripUndefined({
        [`sales_orders/${orderId}`]: res.order,
        [`order_events/${orderId}/${res.event.id}`]: res.event,
      })
    );
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.order.fpoId,
      entityType: "sales_order",
      entityId: orderId,
      action: "ORDER_STATUS_CHANGED",
      summary: `Order ${orderId} moved ${res.event.fromStatus} -> ${toStatus}.`,
    });
    return res;
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.orders.findIndex((o) => o.id === orderId);
    const res = applyTransition(idx === -1 ? null : store.orders[idx]!);
    if (!res.ok) return res;

    store.orders[idx] = res.order;
    store.orderEvents.push(res.event);
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: res.order.fpoId,
      entityType: "sales_order",
      entityId: orderId,
      action: "ORDER_STATUS_CHANGED",
      summary: `Order ${orderId} moved ${res.event.fromStatus} -> ${toStatus}.`,
    });
    return res;
  });
}

/** Records actual weighbridge slips separately from pledged estimates. */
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
): Promise<RepoResult<{ weighments: WeighmentRecord[] }>> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const order = (await admin.db.ref(`sales_orders/${orderId}`).get()).val() as SalesOrder | null;
    if (!order) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Order not found." };
    }
    if (!isFpoAuthorizedForOrder(actor, order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record weighments." };
    }
    const created = buildWeighmentRecords(actor, orderId, records);
    await admin.db.ref(`weighments/${orderId}`).update(stripUndefined(mapById(created, (w) => w.id)));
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
    if (!isFpoAuthorizedForOrder(actor, order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record weighments." };
    }
    const created = buildWeighmentRecords(actor, orderId, records);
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

function deriveFallbackWeighments(
  actor: AuthenticatedActor,
  order: SalesOrder,
  allocations: LotPledgeAllocation[]
): WeighmentRecord[] {
  return allocations
    .filter((a) => a.lotId === order.lotId && a.status === "active")
    .map((a) => ({
      id: makeId("wgh-auto"),
      salesOrderId: order.id,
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

/** Reconciles farmer-level payouts with duplicate-settlement protection. */
export async function recordOrderSettlement(
  actor: AuthenticatedActor,
  orderId: string,
  input: {
    pooledCostsPaise: number;
    buyerDeductions: SettlementDeduction[];
    paymentStatus: SettlementEntry["paymentStatus"];
    paymentReference?: string;
  }
): Promise<RepoResult<{ entries: SettlementEntry[] }>> {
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
    if (!isFpoAuthorizedForOrder(actor, order.fpoId)) {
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
      orderWeighments = deriveFallbackWeighments(actor, order, allAllocs);
    }
    if (orderWeighments.length === 0) {
      return {
        ok: false,
        status: 409,
        code: "WEIGHMENT_REQUIRED",
        message: "Record actual weighment before generating settlement.",
      };
    }

    const { summary, nextStatus, event, updatedAt } = deriveSettlementArtifacts(
      actor,
      order,
      orderWeighments,
      input
    );
    await db.ref().update(
      stripUndefined({
        [`settlement_entries/${orderId}`]: mapById(summary.entries, (e) => e.id),
        [`sales_orders/${orderId}`]: { ...order, status: nextStatus, updatedAt },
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
    if (!isFpoAuthorizedForOrder(actor, order.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Only FPO manager can record settlement." };
    }
    if (store.settlements.some((s) => s.salesOrderId === orderId)) {
      return {
        ok: false,
        status: 409,
        code: "DUPLICATE_SETTLEMENT",
        message: "Settlement already recorded for this order. Create an explicit adjustment event instead of overwriting.",
      };
    }

    let orderWeighments = store.weighments.filter((w) => w.salesOrderId === orderId);
    if (orderWeighments.length === 0) {
      orderWeighments = deriveFallbackWeighments(actor, order, store.allocations);
    }
    if (orderWeighments.length === 0) {
      return {
        ok: false,
        status: 409,
        code: "WEIGHMENT_REQUIRED",
        message: "Record actual weighment before generating settlement.",
      };
    }

    const { summary, nextStatus, event, updatedAt } = deriveSettlementArtifacts(
      actor,
      order,
      orderWeighments,
      input
    );
    store.settlements.push(...summary.entries);
    store.orders[orderIdx] = { ...order, status: nextStatus, updatedAt };
    store.orderEvents.push(event);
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

/** Lists recent audit events for authorized FPO managers and admins. */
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
