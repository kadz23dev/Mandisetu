import { NextResponse } from "next/server";
import { apiError } from "@/lib/security/api-response";
import { resolveActor } from "@/lib/security/auth-guard";
import { listAuditEvents, listOrdersWorkspace } from "@/lib/store/repository";

export async function GET(request: Request) {
  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  if (!actor) {
    return apiError(401, "UNAUTHENTICATED", "Authentication required.");
  }
  const [workspace, auditEvents] = await Promise.all([
    listOrdersWorkspace(actor),
    listAuditEvents(actor),
  ]);
  return NextResponse.json({
    ...workspace,
    auditEvents,
  });
}
