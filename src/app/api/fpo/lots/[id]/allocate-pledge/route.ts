import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import {
  getIdempotencyRecord,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { allocatePledgeToLotAtomic } from "@/lib/store/repository";

const AllocateSchema = z.object({
  pledgeId: z.string().min(1).max(80),
  quantity: z.number().positive().max(100_000),
});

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
      "Only authorized FPO managers can allocate pledges to a collective lot."
    );
  }

  const { id: lotId } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = getIdempotencyRecord(
      actor.uid,
      `alloc:${lotId}:${idempotencyKey}`
    );
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.status });
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = AllocateSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const result = await allocatePledgeToLotAtomic(
    actor,
    lotId,
    parsed.data.pledgeId,
    parsed.data.quantity
  );

  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403
        ? "FORBIDDEN"
        : result.status === 404
          ? "NOT_FOUND"
          : "CONFLICT",
      result.message,
      [{ code: result.code }]
    );
  }

  const responsePayload = {
    allocation: result.allocation,
    readiness: result.readiness,
  };
  if (idempotencyKey) {
    saveIdempotencyRecord(
      actor.uid,
      `alloc:${lotId}:${idempotencyKey}`,
      200,
      responsePayload
    );
  }

  return NextResponse.json(responsePayload);
}
