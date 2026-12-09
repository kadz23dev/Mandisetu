import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import {
  getIdempotencyRecord,
  saveIdempotencyRecord,
} from "@/lib/security/idempotency";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeUserText } from "@/lib/security/sanitize";
import {
  createFarmerPledge,
  listFarmerPledges,
} from "@/lib/store/repository";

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
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["farmer", "fpo_manager", "admin"])) {
    return apiError(403, "FORBIDDEN", "Only farmers or FPO managers can submit pledges.");
  }

  const rl = checkRateLimit(`pledge:${actor.uid}`, 20, 60_000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many pledge requests.");
  }

  const idempotencyKey =
    request.headers.get("Idempotency-Key") || crypto.randomUUID();
  const cached = getIdempotencyRecord(actor.uid, `pledge:${idempotencyKey}`);
  if (cached) {
    return NextResponse.json(cached.body, { status: cached.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = CreatePledgeSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }
  if (parsed.data.harvestFrom > parsed.data.harvestTo) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Harvest start date cannot be after harvest end date."
    );
  }

  const pledge = await createFarmerPledge(actor, {
    ...parsed.data,
    variety: sanitizeUserText(parsed.data.variety, 60),
    grade: sanitizeUserText(parsed.data.grade, 40),
    pickupArea: sanitizeUserText(parsed.data.pickupArea, 120),
    idempotencyKey,
  });

  const payload = { pledge };
  saveIdempotencyRecord(actor.uid, `pledge:${idempotencyKey}`, 201, payload);
  return NextResponse.json(payload, { status: 201 });
}
