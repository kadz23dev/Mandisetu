import { NextResponse } from "next/server";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import { cancelFarmerPledge } from "@/lib/store/repository";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await resolveActor(request);
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  const { id } = await context.params;
  const result = await cancelFarmerPledge(actor, id);
  if (!result.ok) {
    return apiError(
      result.status,
      result.code === "FORBIDDEN"
        ? "FORBIDDEN"
        : result.code === "NOT_FOUND"
          ? "NOT_FOUND"
          : "CONFLICT",
      result.message
    );
  }
  return NextResponse.json({ pledge: result.pledge });
}
