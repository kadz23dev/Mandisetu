import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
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
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "order-events", maxRequests: 30, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, OrderEventSchema);
  if (!parsed.ok) return parsed.response;

  const { id } = await context.params;
  const result = await transitionOrderStatus(
    auth.actor,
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
