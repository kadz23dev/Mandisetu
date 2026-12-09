"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, Clock } from "lucide-react";
import type { UserRole } from "@/domain/types";
import { useAppContext } from "@/lib/i18n/LocaleContext";

interface RolePageGuardProps {
  allowedRoles: UserRole[];
  redirectMap?: Partial<Record<UserRole, string>>;
  requireActiveApproval?: boolean;
  children: React.ReactNode;
}

export function RolePageGuard({
  allowedRoles,
  redirectMap,
  requireActiveApproval = true,
  children,
}: RolePageGuardProps) {
  const router = useRouter();
  const { actor, firebaseConfigured } = useAppContext();

  const isPending =
    actor?.approvalStatus === "pending_fpo_approval" ||
    actor?.approvalStatus === "pending_buyer_review";

  useEffect(() => {
    if (!actor) return;
    if (requireActiveApproval && isPending) {
      router.replace("/pending-approval");
      return;
    }
    const targetRedirect = redirectMap?.[actor.role];
    if (targetRedirect) {
      router.replace(targetRedirect);
    }
  }, [actor, isPending, redirectMap, requireActiveApproval, router]);

  if (!actor) {
    if (firebaseConfigured) {
      return (
        <div className="rounded-3xl border border-[#E4DFD0] bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#4B574B]">
            Please sign in to access this workspace.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#1B5E20] px-5 text-xs font-bold text-white"
          >
            Go to Login →
          </Link>
        </div>
      );
    }
    return <>{children}</>;
  }

  if (requireActiveApproval && isPending) {
    return (
      <div className="rounded-3xl border border-amber-300 bg-amber-50 p-8 text-center shadow-sm">
        <Clock className="mx-auto h-8 w-8 text-amber-800" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-extrabold text-amber-950">
          Approval Pending
        </h2>
        <p className="mt-1 text-sm text-amber-900">
          Redirecting to your application status page…
        </p>
      </div>
    );
  }

  if (redirectMap?.[actor.role]) {
    return null;
  }

  if (!allowedRoles.includes(actor.role)) {
    return (
      <section
        role="alert"
        className="mx-auto max-w-xl rounded-3xl border border-red-300 bg-red-50 p-8 text-center shadow-sm"
      >
        <ShieldAlert className="mx-auto h-9 w-9 text-red-700" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-extrabold text-red-950">
          403 — Access Restricted
        </h2>
        <p className="mt-2 text-sm text-red-900">
          Your active role (<strong>{actor.role}</strong>) is not authorized to open
          this workspace.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href={
              actor.role === "fpo_manager"
                ? "/fpo"
                : actor.role === "buyer"
                  ? "/buyers"
                  : "/"
            }
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[#1B5E20] px-5 text-xs font-bold text-white"
          >
            Open My Workspace →
          </Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
