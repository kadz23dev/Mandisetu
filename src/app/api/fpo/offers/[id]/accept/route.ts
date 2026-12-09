import { NextResponse } from "next/server";
import { apiError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import {
  getIdempotencyRecord,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { acceptBuyerOfferAtomic } from "@/lib/store/repository";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["fpo_manager", "admin"])) {
    return apiError(
      403,
      "FORBIDDEN",
      "Only authorized FPO managers can accept buyer offers."
    );
  }

  const { id: offerId } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = getIdempotencyRecord(
      actor.uid,
      `accept-offer:${offerId}:${idempotencyKey}`
    );
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.status });
    }
  }

  const result = await acceptBuyerOfferAtomic(actor, offerId);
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
      actor.uid,
      `accept-offer:${offerId}:${idempotencyKey}`,
      200,
      payload
    );
  }
  return NextResponse.json(payload);
}
