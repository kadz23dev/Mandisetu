import { NextResponse } from "next/server";
import { z } from "zod";
import { toPaise } from "@/domain/money";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import { requireApprovedBuyer } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import {
  createBuyerRequirement,
  listBuyersAndRequirements,
  updateBuyerReviewStatus,
} from "@/lib/store/repository";

const CreateRequirementSchema = z.object({
  commodityId: z.string().min(1).max(60),
  varietySpec: z.string().min(1).max(60),
  acceptedGrades: z.array(z.string().min(1).max(40)).min(1).max(5),
  quantityMinQuintal: z.number().positive().max(100_000),
  quantityTargetQuintal: z.number().positive().max(100_000),
  deliveryArea: z.string().min(2).max(120),
  deliveryWindowStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deliveryWindowEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  offeredPriceRupeesPerQuintal: z.number().positive().max(200_000).optional(),
  terms: z.string().min(4).max(300),
  expiresAt: z.string().min(10).max(40),
});

const ReviewStatusSchema = z.object({
  orgId: z.string().min(1).max(80),
  reviewStatus: z.enum([
    "unreviewed",
    "documents_submitted",
    "platform_reviewed",
    "rejected",
    "suspended",
  ]),
  reviewNote: z.string().min(4).max(300),
});

export async function GET(request: Request) {
  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  const data = await listBuyersAndRequirements(actor);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const auth = await requireActorAndRole(
    request,
    ["buyer", "admin"],
    { scope: "buyer-req", maxRequests: 15, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const buyerCheck = requireApprovedBuyer(auth.actor);
  if (buyerCheck) return buyerCheck;

  const parsed = await parseJsonBody(request, CreateRequirementSchema);
  if (!parsed.ok) return parsed.response;

  const requirement = await createBuyerRequirement(auth.actor, {
    commodityId: parsed.data.commodityId,
    varietySpec: sanitizeUserText(parsed.data.varietySpec, 60),
    acceptedGrades: parsed.data.acceptedGrades,
    quantityMinQuintal: parsed.data.quantityMinQuintal,
    quantityTargetQuintal: parsed.data.quantityTargetQuintal,
    deliveryArea: sanitizeUserText(parsed.data.deliveryArea, 120),
    deliveryWindowStart: parsed.data.deliveryWindowStart,
    deliveryWindowEnd: parsed.data.deliveryWindowEnd,
    offeredPricePerQuintalPaise:
      parsed.data.offeredPriceRupeesPerQuintal !== undefined
        ? toPaise(parsed.data.offeredPriceRupeesPerQuintal)
        : undefined,
    terms: sanitizeUserText(parsed.data.terms, 300),
    expiresAt: parsed.data.expiresAt,
  });

  return NextResponse.json({ requirement }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireActorAndRole(
    request,
    ["admin"],
    { scope: "buyer-review", maxRequests: 20, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, ReviewStatusSchema);
  if (!parsed.ok) return parsed.response;

  const result = await updateBuyerReviewStatus(
    auth.actor,
    parsed.data.orgId,
    parsed.data.reviewStatus,
    sanitizeUserText(parsed.data.reviewNote, 300)
  );
  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403 ? "FORBIDDEN" : "NOT_FOUND",
      result.message
    );
  }
  return NextResponse.json({ profile: result.profile });
}
