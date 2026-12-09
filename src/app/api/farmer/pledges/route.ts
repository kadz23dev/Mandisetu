import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import {
  getIdempotencyRecordAsync,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { createFarmerPledge, listFarmerPledges } from "@/lib/store/repository";

const CreatePledgeSchema = z.object({
  fpoId: z.string().min(1).max(80).default("fpo-sahyadri"),
  commodityId: z.string().min(1).max(60),
  variety: z.string().min(1).max(60),
  grade: z.string().min(1).max(40),
  availableQuantity: z.number().positive().max(50_000),
  unit: z.enum(["kg", "quintal", "tonne"]),
  harvestFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  harvestTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pickupArea: z.string().min(2).max(120),
  pickupRadiusKm: z.number().min(0).max(500).optional(),
  qualityAcknowledged: z.boolean(),
});

export async function GET(request: Request) {
  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  const pledges = await listFarmerPledges(actor);
  return NextResponse.json({ pledges });
}

export async function POST(request: Request) {
  const auth = await requireActorAndRole(
    request,
    ["farmer", "fpo_manager", "admin"],
    { scope: "pledge", maxRequests: 20, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const idempotencyKey =
    request.headers.get("Idempotency-Key") || crypto.randomUUID();
  const cached = await getIdempotencyRecordAsync(
    auth.actor.uid,
    `pledge:${idempotencyKey}`
  );
  if (cached) {
    return NextResponse.json(cached.body, { status: cached.status });
  }

  const parsed = await parseJsonBody(request, CreatePledgeSchema);
  if (!parsed.ok) return parsed.response;

  if (parsed.data.harvestFrom > parsed.data.harvestTo) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Harvest start date cannot be after harvest end date."
    );
  }

  const pledge = await createFarmerPledge(auth.actor, {
    ...parsed.data,
    variety: sanitizeUserText(parsed.data.variety, 60),
    grade: sanitizeUserText(parsed.data.grade, 40),
    pickupArea: sanitizeUserText(parsed.data.pickupArea, 120),
    idempotencyKey,
  });

  const payload = { pledge };
  saveIdempotencyRecord(auth.actor.uid, `pledge:${idempotencyKey}`, 201, payload);
  return NextResponse.json(payload, { status: 201 });
}
