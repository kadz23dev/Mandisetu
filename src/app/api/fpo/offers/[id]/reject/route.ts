import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { requireApprovedFpoManager } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { rejectBuyerOffer } from "@/lib/store/repository";

const RejectOfferSchema = z.object({
  reason: z.string().max(240).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(request, ["fpo_manager", "admin"], {
    scope: "fpo-reject-offer",
    maxRequests: 20,
    windowMs: 60_000,
  });
  if (!auth.ok) return auth.response;

  const fpoErr = requireApprovedFpoManager(auth.actor);
  if (fpoErr) return fpoErr;

  const parsed = await parseJsonBody(request, RejectOfferSchema);
  if (!parsed.ok) return parsed.response;

  const { id: offerId } = await context.params;
  const result = await rejectBuyerOffer(
    auth.actor,
    offerId,
    parsed.data.reason ? sanitizeUserText(parsed.data.reason, 240) : undefined
  );
  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403 ? "FORBIDDEN" : result.status === 404 ? "NOT_FOUND" : "CONFLICT",
      result.message
    );
  }
  return NextResponse.json({ offer: result.offer });
}
