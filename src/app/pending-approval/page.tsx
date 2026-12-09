"use client";

import React from "react";
import Link from "next/link";
import { Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function PendingApprovalPage() {
  const { actor } = useAppContext();

  const status = actor?.approvalStatus ?? "pending_fpo_approval";
  const isRejected = status === "rejected" || status === "suspended";
  const isActive = status === "active";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-3xl border border-[#E4DFD0] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          {isActive ? (
            <ShieldCheck className="h-8 w-8 text-[#1B5E20]" aria-hidden="true" />
          ) : isRejected ? (
            <ShieldAlert className="h-8 w-8 text-red-700" aria-hidden="true" />
          ) : (
            <Clock className="h-8 w-8 text-amber-700" aria-hidden="true" />
          )}
          <div>
            <h2 className="text-2xl font-extrabold text-[#153F18]">
              {isActive
                ? "Account Approved"
                : isRejected
                  ? "Application Not Approved"
                  : actor?.requestedRole === "buyer"
                    ? "Buyer Business Review Pending"
                    : "FPO Manager Approval Pending"}
            </h2>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4B574B]">
              Status: {status}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-5 text-sm text-[#182218]">
          <p>
            <strong>Account:</strong> {actor?.displayName ?? "Authenticated Member"} (
            {actor?.requestedRole ?? "applicant"})
          </p>
          {actor?.fpoApplication && (
            <p>
              <strong>FPO Organization Requested:</strong>{" "}
              {actor.fpoApplication.orgName} • {actor.fpoApplication.district}
            </p>
          )}
          {actor?.buyerApplication && (
            <p>
              <strong>Buyer Business Submitted:</strong>{" "}
              {actor.buyerApplication.businessName} • {actor.buyerApplication.district}
            </p>
          )}
          <p className="text-xs text-[#4B574B]">
            {isActive
              ? "Your organization membership is active."
              : "To prevent unauthorized organization access, only an authorized platform administrator can approve FPO Manager or Buyer accounts and assign organization membership."}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {isActive && (
            <Link
              href={
                actor?.role === "fpo_manager"
                  ? "/fpo"
                  : actor?.role === "buyer"
                    ? "/buyers"
                    : "/"
              }
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#1B5E20] px-5 text-xs font-bold text-white"
            >
              Open Approved Workspace →
            </Link>
          )}
          <Link
            href="/markets"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#153F18]"
          >
            Browse Public Market Prices
          </Link>
          <Link
            href="/account"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#153F18]"
          >
            Account &amp; Profile
          </Link>
        </div>
      </section>
    </div>
  );
}
