import { NextResponse } from "next/server";
import { z } from "zod";
import { toPaise } from "@/domain/money";
import { apiError } from "@/lib/security/api-response";
import {
  getIdempotencyRecordAsync,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { recordOrderSettlement } from "@/lib/store/repository";

const SettlementSchema = z.object({
  pooledCostsRupees: z.number().min(0).max(5_000_000),
  buyerDeductions: z
    .array(
      z.object({
        label: z.string().min(1).max(80),
        amountRupees: z.number().min(0).max(5_000_000),
      })
    )
    .max(10)
    .default([]),
  paymentStatus: z
    .enum(["pending", "recorded_partial", "recorded_paid"])
    .default("recorded_paid"),
  paymentReference: z.string().max(80).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "settlements", maxRequests: 15, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await getIdempotencyRecordAsync(
      auth.actor.uid,
      `settle:${id}:${idempotencyKey}`
    );
    if (cached) {
      return NextResponse.json(cached.body, { status: cached.status });
    }
  }

  const parsed = await parseJsonBody(request, SettlementSchema);
  if (!parsed.ok) return parsed.response;

  const result = await recordOrderSettlement(auth.actor, id, {
    pooledCostsPaise: toPaise(parsed.data.pooledCostsRupees),
    buyerDeductions: parsed.data.buyerDeductions.map((d) => ({
      label: sanitizeUserText(d.label, 80),
      amountPaise: toPaise(d.amountRupees),
    })),
    paymentStatus: parsed.data.paymentStatus,
    paymentReference: parsed.data.paymentReference
      ? sanitizeUserText(parsed.data.paymentReference, 80)
      : undefined,
  });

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

  const payload = { entries: result.entries };
  if (idempotencyKey) {
    saveIdempotencyRecord(
      auth.actor.uid,
      `settle:${id}:${idempotencyKey}`,
      201,
      payload
    );
  }
  return NextResponse.json(payload, { status: 201 });
}
