import { NextResponse } from "next/server";
import { z } from "zod";
import { toPaise } from "@/domain/money";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import {
  getIdempotencyRecord,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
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
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["fpo_manager", "admin"])) {
    return apiError(403, "FORBIDDEN", "Only FPO managers can reconcile settlements.");
  }

  const { id } = await context.params;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey) {
    const cached = getIdempotencyRecord(
      actor.uid,
      `settle:${id}:${idempotencyKey}`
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

  const parsed = SettlementSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const result = await recordOrderSettlement(actor, id, {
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
    saveIdempotencyRecord(actor.uid, `settle:${id}:${idempotencyKey}`, 201, payload);
  }
  return NextResponse.json(payload, { status: 201 });
}
