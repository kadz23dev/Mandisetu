import { NextResponse } from "next/server";
import { z } from "zod";
import { toPaise } from "@/domain/money";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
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
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["buyer", "admin"])) {
    return apiError(403, "FORBIDDEN", "Only buyers can submit offers on lots.");
  }

  const rl = checkRateLimit(`offer:${actor.uid}`, 15, 60_000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Offer rate limit exceeded.");
  }

  const { id: lotId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = SubmitOfferSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const result = await submitBuyerOffer(actor, lotId, {
    pricePerUnitPaise: toPaise(parsed.data.priceRupeesPerUnit),
    unit: parsed.data.unit,
    quantity: parsed.data.quantity,
    qualityTerms: sanitizeUserText(parsed.data.qualityTerms, 240),
    pickupOrDeliveryTerms: sanitizeUserText(parsed.data.pickupOrDeliveryTerms, 240),
    paymentTerms: sanitizeUserText(parsed.data.paymentTerms, 240),
    validUntil: parsed.data.validUntil,
  });

  if (!result.ok) {
    return apiError(result.status, "NOT_FOUND", result.message);
  }
  return NextResponse.json({ offer: result.offer }, { status: 201 });
}
