import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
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
  const auth = await requireActorAndRole(
    request,
    ["fpo_manager", "admin"],
    { scope: "weighments", maxRequests: 20, windowMs: 60_000 }
  );
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, WeighmentSchema);
  if (!parsed.ok) return parsed.response;

  const { id } = await context.params;
  try {
    const result = await recordOrderWeighment(auth.actor, id, parsed.data.records);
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
