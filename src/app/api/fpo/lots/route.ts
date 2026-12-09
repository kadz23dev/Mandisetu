import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import { requireApprovedFpoManager } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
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
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "create-lot", maxRequests: 15, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const fpoCheck = requireApprovedFpoManager(auth.actor);
  if (fpoCheck) return fpoCheck;

  const parsed = await parseJsonBody(request, CreateLotSchema);
  if (!parsed.ok) return parsed.response;

  const lot = await createCollectiveLot(auth.actor, {
    ...parsed.data,
    title: sanitizeUserText(parsed.data.title, 120),
    variety: sanitizeUserText(parsed.data.variety, 60),
    pickupArea: sanitizeUserText(parsed.data.pickupArea, 120),
  });

  return NextResponse.json({ lot }, { status: 201 });
}
