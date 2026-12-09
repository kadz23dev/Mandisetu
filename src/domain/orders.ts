import type { BuyerOffer, OrderStatus } from "./types";

/**
 * Valid order state transitions enforcing strict lifecycle governance.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["open_for_offers", "cancelled"],
  open_for_offers: ["offer_received", "cancelled"],
  offer_received: ["offer_accepted", "open_for_offers", "cancelled"],
  offer_accepted: ["collection_scheduled", "cancelled", "disputed"],
  collection_scheduled: ["collected", "cancelled", "disputed"],
  collected: ["weighed", "disputed"],
  weighed: ["dispatched", "disputed"],
  dispatched: ["delivered", "disputed"],
  delivered: ["settlement_pending", "disputed"],
  settlement_pending: ["partially_settled", "settled", "disputed"],
  partially_settled: ["settled", "disputed"],
  settled: [],
  cancelled: [],
  disputed: ["settlement_pending", "cancelled"],
};

export const ORDER_STAGE_SEQUENCE: OrderStatus[] = [
  "draft",
  "open_for_offers",
  "offer_received",
  "offer_accepted",
  "collection_scheduled",
  "collected",
  "weighed",
  "dispatched",
  "delivered",
  "settlement_pending",
  "partially_settled",
  "settled",
];

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus
): boolean {
  const allowed = ORDER_TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

export function isOfferExpired(
  offer: Pick<BuyerOffer, "validUntil" | "status">,
  referenceNow: Date = new Date()
): boolean {
  if (offer.status === "expired") return true;
  const expiry = Date.parse(offer.validUntil);
  if (Number.isNaN(expiry)) return true;
  return expiry < referenceNow.getTime();
}

export function canAcceptBuyerOffer(
  offer: BuyerOffer,
  referenceNow: Date = new Date()
): { ok: true } | { ok: false; code: string; message: string } {
  if (offer.status !== "submitted" && offer.status !== "under_review") {
    return {
      ok: false,
      code: "OFFER_NOT_ACTIONABLE",
      message: `Offer status "${offer.status}" cannot be accepted.`,
    };
  }
  if (isOfferExpired(offer, referenceNow)) {
    return {
      ok: false,
      code: "OFFER_EXPIRED",
      message: `Offer expired on ${offer.validUntil}.`,
    };
  }
  return { ok: true };
}
