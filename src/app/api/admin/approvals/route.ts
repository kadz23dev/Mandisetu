import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/security/api-response";
import { requireAdmin, requireAuthenticated } from "@/lib/security/permissions";
import { parseJsonBody, requireActorAndRole } from "@/lib/security/route-helpers";
import { sanitizeUserText } from "@/lib/security/sanitize";
import {
  decideUserApplication,
  listAdminApplications,
} from "@/lib/store/repository";

const ApprovalDecisionSchema = z.object({
  targetUid: z.string().min(2).max(128),
  decision: z.enum(["approve", "reject"]),
  orgId: z.string().min(2).max(80).optional(),
  note: z.string().max(300).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAuthenticated(request);
  if (!auth.ok) return auth.response;

  const adminErr = requireAdmin(auth.actor);
  if (adminErr) return adminErr;

  const res = await listAdminApplications(auth.actor);
  if (!res.ok) {
    return apiError(res.status, "FORBIDDEN", res.message);
  }
  return NextResponse.json({ users: res.users });
}

export async function POST(request: Request) {
  const auth = await requireActorAndRole(request, ["admin"], {
    scope: "admin-approval",
    maxRequests: 30,
    windowMs: 60_000,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, ApprovalDecisionSchema);
  if (!parsed.ok) return parsed.response;

  const result = await decideUserApplication(
    auth.actor,
    parsed.data.targetUid,
    parsed.data.decision,
    {
      orgId: parsed.data.orgId ? sanitizeUserText(parsed.data.orgId, 80) : undefined,
      note: parsed.data.note ? sanitizeUserText(parsed.data.note, 300) : undefined,
    }
  );

  if (!result.ok) {
    return apiError(
      result.status,
      result.status === 404 ? "NOT_FOUND" : "FORBIDDEN",
      result.message
    );
  }
  return NextResponse.json({ profile: result.profile });
}
