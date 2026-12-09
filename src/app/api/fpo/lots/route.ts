import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import { sanitizeUserText } from "@/lib/security/sanitize";
import {
  createCollectiveLot,
  listCollectiveLotsWithReadiness,
} from "@/lib/store/repository";

const CreateLotSchema = z.object({
  title: z.string().min(3).max(120),
  commodityId: z.string().min(1).max(60),
  variety: z.string().min(1).max(60),
  acceptedGrades: z.array(z.string().min(1).max(40)).min(1).max(5),
  targetQuantity: z.number().positive().max(100_000),
  unit: z.enum(["kg", "quintal", "tonne"]),
  harvestWindowStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  harvestWindowEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pickupArea: z.string().min(2).max(120),
  maxPickupRadiusKm: z.number().positive().max(500).default(40),
  buyerRequirementId: z.string().max(80).optional(),
});

export async function GET(request: Request) {
  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  const lots = await listCollectiveLotsWithReadiness(actor);
  return NextResponse.json({ lots });
}

export async function POST(request: Request) {
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["fpo_manager", "admin"])) {
    return apiError(
      403,
      "FORBIDDEN",
      "Only authorized FPO managers can create collective lots."
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = CreateLotSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const lot = await createCollectiveLot(actor, {
    ...parsed.data,
    title: sanitizeUserText(parsed.data.title, 120),
    variety: sanitizeUserText(parsed.data.variety, 60),
    pickupArea: sanitizeUserText(parsed.data.pickupArea, 120),
  });

  return NextResponse.json({ lot }, { status: 201 });
}
