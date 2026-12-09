"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import type { UserProfileRecord } from "@/domain/types";
import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function AdminApprovalsPage() {
  const { actor } = useAppContext();
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orgIdInput, setOrgIdInput] = useState<Record<string, string>>({});

  const loadApplications = useCallback(async () => {
    if (!actor || actor.role !== "admin") return;
    setError(null);
    const res = await fetch("/api/admin/approvals", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { users: UserProfileRecord[] };
      setUsers(data.users);
    }
  }, [actor]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleDecision = async (
    targetUid: string,
    decision: "approve" | "reject"
  ) => {
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/admin/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetUid,
        decision,
        orgId: orgIdInput[targetUid] || undefined,
      }),
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to save decision.");
      return;
    }
    setFeedback(`Application for ${targetUid} ${decision}d.`);
    await loadApplications();
  };

  return (
    <RolePageGuard allowedRoles={["admin"]}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-[#1B5E20]" aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-extrabold text-[#153F18]">
              Admin Role &amp; Buyer Review Console
            </h2>
            <p className="text-sm text-[#4B574B]">
              Approve or reject pending FPO Manager and Buyer applications and assign
              verified organization IDs.
            </p>
          </div>
        </div>

        {feedback && (
          <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950">
            {feedback}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900">
            {error}
          </div>
        )}

        <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-3">
          {users.length === 0 ? (
            <p className="text-sm text-[#4B574B]">
              No pending or registered applications loaded yet.
            </p>
          ) : (
            users.map((u) => (
              <div
                key={u.uid}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[#153F18]">
                    {u.displayName} • Requested: {u.requestedRole}
                  </p>
                  <p className="text-xs text-[#4B574B]">
                    Status: <strong>{u.approvalStatus}</strong> • Org:{" "}
                    {u.fpoId || u.buyerOrgId || "Unassigned"}
                  </p>
                  {u.fpoApplication && (
                    <p className="text-xs text-[#4B574B]">
                      FPO Org: {u.fpoApplication.orgName} ({u.fpoApplication.district})
                    </p>
                  )}
                  {u.buyerApplication && (
                    <p className="text-xs text-[#4B574B]">
                      Business: {u.buyerApplication.businessName} (
                      {u.buyerApplication.district})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Assign orgId (optional)"
                    value={orgIdInput[u.uid] ?? ""}
                    onChange={(e) =>
                      setOrgIdInput((prev) => ({ ...prev, [u.uid]: e.target.value }))
                    }
                    className="min-h-[40px] rounded-xl border border-[#D8D3C4] bg-white px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleDecision(u.uid, "approve")}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#1B5E20] px-3 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDecision(u.uid, "reject")}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-red-300 bg-white px-3 text-xs font-bold text-red-800"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </RolePageGuard>
  );
}
