import { NextResponse } from "next/server";
import { apiError } from "@/lib/security/api-response";
import {
  getIdempotencyRecordAsync,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { requireActorAndRole } from "@/lib/security/route-helpers";
import { acceptBuyerOfferAtomic } from "@/lib/store/repository";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "accept-offer", maxRequests: 20, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const { id: offerId } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await getIdempotencyRecordAsync(
      auth.actor.uid,
      `accept-offer:${offerId}:${idempotencyKey}`
    );
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.status });
    }
  }

  const result = await acceptBuyerOfferAtomic(auth.actor, offerId);
  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403
        ? "FORBIDDEN"
        : result.status === 404
          ? "NOT_FOUND"
          : "CONFLICT",
      result.message
    );
  }

  const payload = { order: result.order, offer: result.offer };
  if (idempotencyKey) {
    saveIdempotencyRecord(
      auth.actor.uid,
      `accept-offer:${offerId}:${idempotencyKey}`,
      200,
      payload
    );
  }
  return NextResponse.json(payload);
}
