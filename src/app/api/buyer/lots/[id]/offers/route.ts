import { NextResponse } from "next/server";
import { z } from "zod";
import { toPaise } from "@/domain/money";
import { apiError } from "@/lib/security/api-response";
import { requireApprovedBuyer } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { submitBuyerOffer } from "@/lib/store/repository";

const SubmitOfferSchema = z.object({
  priceRupeesPerUnit: z.number().positive().max(200_000),
  unit: z.enum(["kg", "quintal", "tonne"]).default("quintal"),
  quantity: z.number().positive().max(100_000),
  qualityTerms: z.string().min(3).max(240),
  pickupOrDeliveryTerms: z.string().min(3).max(240),
  paymentTerms: z.string().min(3).max(240),
  validUntil: z.string().min(10).max(40),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(
    request,
    ["buyer", "admin"],
    { scope: "offer", maxRequests: 15, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const buyerCheck = requireApprovedBuyer(auth.actor);
  if (buyerCheck) return buyerCheck;

  const { id: lotId } = await context.params;
  const parsed = await parseJsonBody(request, SubmitOfferSchema);
  if (!parsed.ok) return parsed.response;

  const result = await submitBuyerOffer(auth.actor, lotId, {
    pricePerUnitPaise: toPaise(parsed.data.priceRupeesPerUnit),
    unit: parsed.data.unit,
    quantity: parsed.data.quantity,
    qualityTerms: sanitizeUserText(parsed.data.qualityTerms, 240),
    pickupOrDeliveryTerms: sanitizeUserText(parsed.data.pickupOrDeliveryTerms, 240),
    paymentTerms: sanitizeUserText(parsed.data.paymentTerms, 240),
    validUntil: parsed.data.validUntil,
  });

  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403 ? "FORBIDDEN" : "NOT_FOUND",
      result.message
    );
  }
  return NextResponse.json({ offer: result.offer }, { status: 201 });
}
