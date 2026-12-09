import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import {
  getIdempotencyRecordAsync,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { allocatePledgeToLotAtomic } from "@/lib/store/repository";

const AllocateSchema = z.object({
  pledgeId: z.string().min(1).max(80),
  quantity: z.number().positive().max(100_000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "allocate-pledge", maxRequests: 30, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const { id: lotId } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await getIdempotencyRecordAsync(
      auth.actor.uid,
      `alloc:${lotId}:${idempotencyKey}`
    );
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.status });
    }
  }

  const parsed = await parseJsonBody(request, AllocateSchema);
  if (!parsed.ok) return parsed.response;

  const result = await allocatePledgeToLotAtomic(
    auth.actor,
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
      auth.actor.uid,
      `alloc:${lotId}:${idempotencyKey}`,
      200,
      responsePayload
    );
  }
  return NextResponse.json(responsePayload);
}
