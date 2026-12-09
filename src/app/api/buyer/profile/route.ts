import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { requireApprovedBuyer } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { updateBuyerBusinessProfile } from "@/lib/store/repository";

const BuyerBusinessSchema = z
  .object({
    orgName: z.string().min(2).max(120),
    district: z.string().min(2).max(80),
    state: z.string().min(2).max(60).default("Maharashtra"),
    businessType: z.enum(["wholesaler", "processor", "retailer", "exporter", "institutional"]),
    licenseReference: z.string().max(80).optional(),
  })
  .strict();

export async function PATCH(request: Request) {
  const auth = await requireActorAndRole(request, ["buyer"], {
    scope: "buyer-profile",
    maxRequests: 15,
    windowMs: 60_000,
  });
  if (!auth.ok) return auth.response;

  const buyerErr = requireApprovedBuyer(auth.actor);
  if (buyerErr) return buyerErr;

  const parsed = await parseJsonBody(request, BuyerBusinessSchema);
  if (!parsed.ok) return parsed.response;

  const result = await updateBuyerBusinessProfile(auth.actor, {
    orgName: sanitizeUserText(parsed.data.orgName, 120),
    district: sanitizeUserText(parsed.data.district, 80),
    state: sanitizeUserText(parsed.data.state, 60),
    businessType: parsed.data.businessType,
    licenseReference: parsed.data.licenseReference
      ? sanitizeUserText(parsed.data.licenseReference, 80)
      : undefined,
  });

  if (!result.ok) {
    return apiError(result.status, "NOT_FOUND", result.message);
  }
  return NextResponse.json({ profile: result.profile });
}
