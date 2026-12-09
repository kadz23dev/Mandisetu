import { NextResponse } from "next/server";
import { requireApprovedFpoManager, requireAuthenticated } from "@/lib/security/permissions";
import { listFpoMembers } from "@/lib/store/repository";

export async function GET(request: Request) {
  const auth = await requireAuthenticated(request);
  if (!auth.ok) return auth.response;

  const fpoErr = requireApprovedFpoManager(auth.actor);
  if (fpoErr) return fpoErr;

  const members = await listFpoMembers(auth.actor);
  return NextResponse.json({ members, fpoId: auth.actor.fpoId });
}
