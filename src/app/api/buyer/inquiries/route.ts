import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { createBuyerInquiry } from "@/lib/store/repository";

const CreateInquirySchema = z.object({
  buyerOrgId: z.string().min(1).max(80),
  commodityId: z.string().min(1).max(60),
  quantityQuintal: z.number().positive().max(100_000),
  message: z.string().min(5).max(300),
});

export async function POST(request: Request) {
  const auth = await requireActorAndRole(
    request,
    ["farmer", "fpo_manager", "admin"],
    { scope: "buyer-inquiry", maxRequests: 20, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, CreateInquirySchema);
  if (!body.ok) return body.response;

  const result = await createBuyerInquiry(auth.actor, {
    buyerOrgId: body.data.buyerOrgId,
    commodityId: body.data.commodityId,
    quantityQuintal: body.data.quantityQuintal,
    message: sanitizeUserText(body.data.message, 300),
  });

  if (!result.ok) {
    return apiError(result.status, "NOT_FOUND", result.message);
  }
  return NextResponse.json({ inquiry: result.inquiry }, { status: 201 });
}
