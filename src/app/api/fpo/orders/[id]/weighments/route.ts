import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import { hasAllowedRole, resolveActor } from "@/lib/security/auth-guard";
import { recordOrderWeighment } from "@/lib/store/repository";

const WeighmentSchema = z.object({
  records: z
    .array(
      z.object({
        pledgeId: z.string().min(1).max(80),
        farmerUserId: z.string().min(1).max(80),
        farmerAlias: z.string().min(1).max(80),
        grossQuantityQuintal: z.number().positive().max(10_000),
        tareQuantityQuintal: z.number().min(0).max(5_000),
        gradeResult: z.string().min(1).max(40),
      })
    )
    .min(1)
    .max(50),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  if (!hasAllowedRole(actor, ["fpo_manager", "admin"])) {
    return apiError(403, "FORBIDDEN", "Only FPO managers can record weighments.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = WeighmentSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const { id } = await context.params;
  try {
    const result = await recordOrderWeighment(actor, id, parsed.data.records);
    if (!result.ok) {
      return apiError(
        result.status,
        result.status === 403 ? "FORBIDDEN" : "NOT_FOUND",
        result.message
      );
    }
    return NextResponse.json({ weighments: result.weighments }, { status: 201 });
  } catch (err) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      err instanceof Error ? err.message : "Invalid weighment slip."
    );
  }
}
