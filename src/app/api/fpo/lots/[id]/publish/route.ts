import { NextResponse } from "next/server";
import { apiError } from "@/lib/security/api-response";
import { requireApprovedFpoManager } from "@/lib/security/permissions";
import { requireActorAndRole } from "@/lib/security/route-helpers";
import { publishCollectiveLot } from "@/lib/store/repository";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireActorAndRole(request, ["fpo_manager", "admin"], {
    scope: "fpo-publish-lot",
    maxRequests: 20,
    windowMs: 60_000,
  });
  if (!auth.ok) return auth.response;

  const fpoErr = requireApprovedFpoManager(auth.actor);
  if (fpoErr) return fpoErr;

  const { id: lotId } = await context.params;
  const result = await publishCollectiveLot(auth.actor, lotId);
  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 403 ? "FORBIDDEN" : result.status === 404 ? "NOT_FOUND" : "CONFLICT",
      result.message
    );
  }
  return NextResponse.json({ lot: result.lot });
}
