import "server-only";
import type {
  BuyerInquiry,
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  BuyerReviewStatus,
  CollectiveLot,
  WeightUnit,
} from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  listLotContributorUserIds,
  publishRealtimeEvents,
} from "@/lib/realtime/publisher";
import type { AuthenticatedActor } from "@/lib/security/auth-guard";
import {
  appendAudit,
  getMemoryStore,
  makeId,
  nowIso,
  stripUndefined,
  withMemoryLock,
} from "./memory-store";
import { isFpoAuthorizedForOrder } from "./orders-store";
import type { RepoResult } from "./pledges-lots";
import { ensureRtdbSeeded } from "./rtdb-seed";

/**
 * Lists buyer profiles, purchase requirements, competing offers, and inquiries
 * strictly scoped to the authenticated actor's role, approval status, and org membership.
 */
export async function listBuyersAndRequirements(
  actor?: AuthenticatedActor | null
): Promise<{
  profiles: BuyerProfile[];
  requirements: BuyerRequirement[];
  offers: BuyerOffer[];
  inquiries: BuyerInquiry[];
}> {
  const admin = getFirebaseAdmin();
  let profiles: BuyerProfile[];
  let requirements: BuyerRequirement[];
  let offers: BuyerOffer[];
  let inquiries: BuyerInquiry[];
  let lots: CollectiveLot[];

  if (admin.configured && admin.db) {
    await ensureRtdbSeeded(admin.db);
    const [pSnap, rSnap, oSnap, iSnap, lSnap] = await Promise.all([
      admin.db.ref("buyer_profiles").get(),
      admin.db.ref("buyer_requirements").get(),
      admin.db.ref("buyer_offers").get(),
      admin.db.ref("buyer_inquiries").get(),
      admin.db.ref("collective_lots").get(),
    ]);
    profiles = pSnap.val() ? (Object.values(pSnap.val()) as BuyerProfile[]) : [];
    requirements = rSnap.val() ? (Object.values(rSnap.val()) as BuyerRequirement[]) : [];
    offers = oSnap.val() ? (Object.values(oSnap.val()) as BuyerOffer[]) : [];
    inquiries = iSnap.val() ? (Object.values(iSnap.val()) as BuyerInquiry[]) : [];
    lots = lSnap.val() ? (Object.values(lSnap.val()) as CollectiveLot[]) : [];
  } else {
    const store = getMemoryStore();
    profiles = store.buyerProfiles;
    requirements = store.buyerRequirements;
    offers = store.buyerOffers;
    inquiries = store.buyerInquiries;
    lots = store.lots;
  }

  if (!actor) {
    return {
      profiles: profiles.filter((p) => p.reviewStatus === "platform_reviewed"),
      requirements: requirements.filter((r) => r.status === "open"),
      offers: [],
      inquiries: [],
    };
  }

  if (actor.role === "admin" && actor.approvalStatus === "active") {
    return { profiles, requirements, offers, inquiries };
  }

  if (actor.role === "fpo_manager") {
    if (actor.approvalStatus !== "active" || !actor.fpoId) {
      return { profiles: [], requirements: [], offers: [], inquiries: [] };
    }
    const ownLotIds = new Set(
      lots.filter((l) => l.fpoId === actor.fpoId).map((l) => l.id)
    );
    return {
      profiles,
      requirements: requirements.filter((r) => r.status === "open"),
      offers: offers.filter((o) => ownLotIds.has(o.lotId)),
      inquiries: inquiries.filter((i) => i.requesterUserId === actor.uid),
    };
  }

  if (actor.role === "buyer") {
    const ownOrg = actor.approvalStatus === "active" ? actor.buyerOrgId : undefined;
    return {
      profiles: profiles.filter(
        (p) => p.reviewStatus === "platform_reviewed" || (ownOrg && p.orgId === ownOrg)
      ),
      requirements: requirements.filter(
        (r) => r.status === "open" || (ownOrg && r.buyerOrgId === ownOrg)
      ),
      offers: ownOrg ? offers.filter((o) => o.buyerOrgId === ownOrg) : [],
      inquiries: ownOrg ? inquiries.filter((i) => i.buyerOrgId === ownOrg) : [],
    };
  }

  return {
    profiles: profiles.filter((p) => p.reviewStatus === "platform_reviewed"),
    requirements: requirements.filter((r) => r.status === "open"),
    offers: [],
    inquiries: inquiries.filter((i) => i.requesterUserId === actor.uid),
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

/** Publishes a buyer demand requirement (requires approved buyer or admin). */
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
  if (
    actor.role !== "admin" &&
    (actor.role !== "buyer" || actor.approvalStatus !== "active" || !actor.buyerOrgId)
  ) {
    throw new Error("Approved Buyer review is required before publishing purchase requirements.");
  }
  const buyerOrgId =
    actor.role === "admin" ? (actor.buyerOrgId ?? "buyer-freshchain") : actor.buyerOrgId!;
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
    await publishRealtimeEvents({
      buyerOrgIds: [buyerOrgId],
      marketplace: true,
      event: {
        type: "REQUIREMENT_CREATED",
        entityType: "requirement",
        entityId: req.id,
        actorRole: actor.role,
        title: "New buyer purchase requirement",
        message: `${req.buyerName} seeks ${req.quantityTargetQuintal} qtl of ${req.commodityId} (${req.varietySpec}).`,
        href: "/buyers#requirements",
        commodityId: req.commodityId,
      },
    });
  } else {
    getMemoryStore().buyerRequirements.unshift(req);
  }
  return req;
}

/** Submits a buyer offer against an eligible collective lot (requires approved buyer or admin). */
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
  if (
    actor.role !== "admin" &&
    (actor.role !== "buyer" || actor.approvalStatus !== "active" || !actor.buyerOrgId)
  ) {
    return {
      ok: false,
      status: 403,
      code: "BUYER_REVIEW_REQUIRED",
      message: "Buyer account must be platform-reviewed before submitting binding offers.",
    };
  }
  const buyerOrgId =
    actor.role === "admin" ? (actor.buyerOrgId ?? "buyer-freshchain") : actor.buyerOrgId!;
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
  const contributors = await listLotContributorUserIds(lotId);
  await publishRealtimeEvents({
    fpoIds: [lot.fpoId],
    buyerOrgIds: [buyerOrgId],
    userIds: contributors,
    event: {
      type: "OFFER_SUBMITTED",
      entityType: "offer",
      entityId: offer.id,
      actorRole: actor.role,
      title: "New buyer offer received",
      message: `${offer.buyerName} offered on ${lot.title} for ${offer.quantity} ${offer.unit}.`,
      href: "/buyers#offers",
      commodityId: lot.commodityId,
      lotId,
    },
  });
  return { ok: true, offer };
}

/** Rejects a buyer offer on an FPO's own lot (FPO Manager or Admin only). */
export async function rejectBuyerOffer(
  actor: AuthenticatedActor,
  offerId: string,
  reason?: string
): Promise<RepoResult<{ offer: BuyerOffer }>> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const offer = (await admin.db.ref(`buyer_offers/${offerId}`).get()).val() as BuyerOffer | null;
    if (!offer) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    const lot = (await admin.db.ref(`collective_lots/${offer.lotId}`).get()).val() as CollectiveLot | null;
    if (!lot || !isFpoAuthorizedForOrder(actor, lot.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized to reject offers for this lot." };
    }
    if (offer.status !== "submitted" && offer.status !== "under_review") {
      return { ok: false, status: 409, code: "CONFLICT", message: `Offer in status "${offer.status}" cannot be rejected.` };
    }
    const updated: BuyerOffer = { ...offer, status: "rejected" };
    await admin.db.ref(`buyer_offers/${offerId}`).set(stripUndefined(updated));
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: lot.fpoId,
      entityType: "buyer_offer",
      entityId: offerId,
      action: "OFFER_REJECTED",
      summary: `Rejected buyer offer ${offerId}${reason ? `: ${reason}` : ""}`,
    });
    await publishRealtimeEvents({
      fpoIds: [lot.fpoId],
      buyerOrgIds: [offer.buyerOrgId],
      event: {
        type: "OFFER_REJECTED",
        entityType: "offer",
        entityId: offerId,
        actorRole: actor.role,
        title: "Buyer offer rejected",
        message: `Offer ${offerId} on ${lot.title} was rejected by FPO.`,
        href: "/buyers#offers",
        lotId: offer.lotId,
      },
    });
    return { ok: true, offer: updated };
  }

  return withMemoryLock(async () => {
    const store = getMemoryStore();
    const idx = store.buyerOffers.findIndex((o) => o.id === offerId);
    if (idx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    const offer = store.buyerOffers[idx]!;
    const lot = store.lots.find((l) => l.id === offer.lotId);
    if (!lot || !isFpoAuthorizedForOrder(actor, lot.fpoId)) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "Not authorized to reject offers for this lot." };
    }
    if (offer.status !== "submitted" && offer.status !== "under_review") {
      return { ok: false, status: 409, code: "CONFLICT", message: `Offer in status "${offer.status}" cannot be rejected.` };
    }
    const updated: BuyerOffer = { ...offer, status: "rejected" };
    store.buyerOffers[idx] = updated;
    await appendAudit({
      actorUserId: actor.uid,
      actorRole: actor.role,
      organizationId: lot.fpoId,
      entityType: "buyer_offer",
      entityId: offerId,
      action: "OFFER_REJECTED",
      summary: `Rejected buyer offer ${offerId}${reason ? `: ${reason}` : ""}`,
    });
    await publishRealtimeEvents({
      fpoIds: [lot.fpoId],
      buyerOrgIds: [offer.buyerOrgId],
      event: {
        type: "OFFER_REJECTED",
        entityType: "offer",
        entityId: offerId,
        actorRole: actor.role,
        title: "Buyer offer rejected",
        message: `Offer ${offerId} on ${lot.title} was rejected by FPO.`,
        href: "/buyers#offers",
        lotId: offer.lotId,
      },
    });
    return { ok: true, offer: updated };
  });
}

/** Withdraws a buyer's own submitted offer. */
export async function withdrawBuyerOffer(
  actor: AuthenticatedActor,
  offerId: string
): Promise<RepoResult<{ offer: BuyerOffer }>> {
  const canWithdraw = (offer: BuyerOffer | null): RepoResult<{ offer: BuyerOffer }> => {
    if (!offer) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Offer not found." };
    }
    if (
      actor.role !== "admin" &&
      (actor.role !== "buyer" ||
        actor.approvalStatus !== "active" ||
        !actor.buyerOrgId ||
        offer.buyerOrgId !== actor.buyerOrgId)
    ) {
      return { ok: false, status: 403, code: "FORBIDDEN", message: "You can only withdraw offers from your own buyer organization." };
    }
    if (offer.status !== "submitted" && offer.status !== "under_review") {
      return { ok: false, status: 409, code: "CONFLICT", message: `Offer in status "${offer.status}" cannot be withdrawn.` };
    }
    return { ok: true, offer: { ...offer, status: "withdrawn" } };
  };

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`buyer_offers/${offerId}`);
    const snap = await ref.get();
    const res = canWithdraw(snap.val() as BuyerOffer | null);
    if (!res.ok) return res;
    await ref.set(stripUndefined(res.offer));
    const lotSnap = await admin.db.ref(`collective_lots/${res.offer.lotId}`).get();
    const lot = lotSnap.val() as CollectiveLot | null;
    await publishRealtimeEvents({
      buyerOrgIds: [res.offer.buyerOrgId],
      fpoIds: lot ? [lot.fpoId] : [],
      event: {
        type: "OFFER_WITHDRAWN",
        entityType: "offer",
        entityId: offerId,
        actorRole: actor.role,
        title: "Buyer offer withdrawn",
        message: `Offer ${offerId} was withdrawn by ${res.offer.buyerName}.`,
        href: "/buyers#offers",
        lotId: res.offer.lotId,
      },
    });
    return res;
  }

  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.buyerOffers.findIndex((o) => o.id === offerId);
    const res = canWithdraw(idx === -1 ? null : store.buyerOffers[idx]!);
    if (!res.ok) return res;
    store.buyerOffers[idx] = res.offer;
    return res;
  });
}

/** Updates a buyer's own business details (never modifying reviewStatus). */
export async function updateBuyerBusinessProfile(
  actor: AuthenticatedActor,
  input: { orgName: string; district: string; state: string; businessType: string; licenseReference?: string }
): Promise<RepoResult<{ profile: BuyerProfile }>> {
  if (actor.role !== "buyer" || !actor.buyerOrgId || actor.approvalStatus !== "active") {
    return { ok: false, status: 403, code: "FORBIDDEN", message: "Approved buyer organization membership required." };
  }
  const orgId = actor.buyerOrgId;
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const ref = admin.db.ref(`buyer_profiles/${orgId}`);
    const existing = (await ref.get()).val() as BuyerProfile | null;
    if (!existing) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Buyer profile not found." };
    }
    const updated: BuyerProfile = {
      ...existing,
      orgName: input.orgName,
      district: input.district,
      state: input.state,
      businessType: input.businessType as BuyerProfile["businessType"],
      licenseReference: input.licenseReference ?? existing.licenseReference,
    };
    await ref.set(stripUndefined(updated));
    return { ok: true, profile: updated };
  }

  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.buyerProfiles.findIndex((b) => b.orgId === orgId);
    if (idx === -1) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "Buyer profile not found." };
    }
    const existing = store.buyerProfiles[idx]!;
    const updated: BuyerProfile = {
      ...existing,
      orgName: input.orgName,
      district: input.district,
      state: input.state,
      businessType: input.businessType as BuyerProfile["businessType"],
      licenseReference: input.licenseReference ?? existing.licenseReference,
    };
    store.buyerProfiles[idx] = updated;
    return { ok: true, profile: updated };
  });
}
