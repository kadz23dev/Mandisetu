import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { transitionOrderStatus } from "@/lib/store/repository";

const OrderEventSchema = z.object({
  toStatus: z.enum([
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
    "cancelled",
    "disputed",
  ]),
  note: z.string().min(3).max(300),
  evidenceReference: z.string().max(120).optional(),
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
      "Only authorized FPO managers can record order status transitions."
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = OrderEventSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const { id } = await context.params;
  const result = await transitionOrderStatus(
    actor,
    id,
    parsed.data.toStatus,
    sanitizeUserText(parsed.data.note, 300),
    parsed.data.evidenceReference
      ? sanitizeUserText(parsed.data.evidenceReference, 120)
      : undefined
  );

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

  return NextResponse.json({ order: result.order, event: result.event });
}
