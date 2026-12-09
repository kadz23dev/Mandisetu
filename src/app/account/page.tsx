"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import {
  CheckCircle2,
  Globe,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import type { LocaleCode, UserRole } from "@/domain/types";
import { getFirebaseClient } from "@/lib/firebase/client";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { LANGUAGES } from "@/lib/i18n/translations";

export default function AccountPage() {
  const router = useRouter();
  const {
    locale,
    setLocale,
    t,
    actor,
    firebaseConfigured,
    refreshSession,
    switchDemoRole,
  } = useAppContext();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editName, setEditName] = useState(actor?.displayName ?? "");
  const [editDistrict, setEditDistrict] = useState(actor?.district ?? "Pune");
  const [editCommodity, setEditCommodity] = useState(
    actor?.primaryCommodity ?? "onion"
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: editName.trim() || undefined,
          district: editDistrict.trim() || undefined,
          preferredLocale: locale,
          primaryCommodity: editCommodity.trim() || undefined,
        }),
      });
      if (res.ok) {
        await refreshSession();
        setMessage("Personal profile saved.");
      } else {
        const err = (await res.json()) as { error?: { message?: string } };
        setMessage(err.error?.message ?? "Could not update profile.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      const fb = getFirebaseClient();
      if (fb.configured && fb.auth) {
        await signOut(fb.auth);
      }
      await fetch("/api/auth/session", { method: "DELETE" });
      await refreshSession();
      router.push("/login");
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewRoleSwitch = async (role: Exclude<UserRole, "admin">) => {
    setBusy(true);
    setMessage(null);
    try {
      await switchDemoRole(role);
      setMessage(`Active workspace switched to ${t.roles[role]}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#153F18]">
          {t.nav.account}
        </h2>
        <p className="mt-1 text-sm text-[#4B574B]">
          Manage your MandiSetu profile, role workspace, language preference, and
          session security.
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF3EB] text-[#1B5E20]">
              <UserCog className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-[#153F18]">
                {actor?.displayName ?? "Guest Visitor"}
              </h3>
              <p className="text-xs text-[#4B574B]">
                Role:{" "}
                <strong>{actor ? t.roles[actor.role] : "Not signed in"}</strong>{" "}
                •{" "}
                {actor?.authProvider === "firebase"
                  ? "Firebase Verified Account"
                  : "Demo Preview Session"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{actor ? "Switch Account / Role" : "Sign In"}</span>
            </Link>
            {actor && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-red-900 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.roles.signOut}</span>
              </button>
            )}
          </div>
        </div>

        {/* Language Preference */}
        <div className="border-t border-[#ECE7DA] pt-4">
          <label
            htmlFor="acc-locale"
            className="flex items-center gap-2 text-sm font-semibold text-[#153F18]"
          >
            <Globe className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
            <span>Preferred Language (11 Indian Languages)</span>
          </label>
          <select
            id="acc-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            className="mt-2 min-h-[44px] w-full max-w-sm rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm font-semibold"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName} ({lang.englishName})
              </option>
            ))}
          </select>
        </div>

        {/* Permitted Personal Profile Form (Cannot modify role or org membership) */}
        {actor && (
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="border-t border-[#ECE7DA] pt-4 space-y-3"
          >
            <p className="text-sm font-bold text-[#153F18]">
              Personal Profile Details
            </p>
            <p className="text-xs text-[#4B574B]">
              Approval Status: <strong>{actor.approvalStatus}</strong>
              {actor.fpoId ? ` • FPO: ${actor.fpoId}` : ""}
              {actor.buyerOrgId ? ` • Buyer Org: ${actor.buyerOrgId}` : ""}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder={actor.displayName}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-dist" className="block text-xs font-semibold">
                  District
                </label>
                <input
                  id="prof-dist"
                  type="text"
                  value={editDistrict}
                  onChange={(e) => setEditDistrict(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-comm" className="block text-xs font-semibold">
                  Primary Commodity
                </label>
                <input
                  id="prof-comm"
                  type="text"
                  value={editCommodity}
                  onChange={(e) => setEditCommodity(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-[#1B5E20] px-5 text-xs font-bold text-white hover:bg-[#144718]"
            >
              Save Profile
            </button>
          </form>
        )}

        {/* Preview Role Switch (only when Firebase Admin isn't active) */}
        {!firebaseConfigured && (
          <div className="border-t border-[#ECE7DA] pt-4 space-y-2.5">
            <p className="text-xs font-bold text-[#153F18]">
              Switch Preview Role Workspace
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(["farmer", "fpo_manager", "buyer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePreviewRoleSwitch(r)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                    actor?.role === r
                      ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                      : "border-[#D8D3C4] bg-[#FAF8F3] text-[#182218] hover:bg-[#EBF3EB]"
                  }`}
                >
                  {t.roles[r]}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#153F18]">
          <ShieldCheck className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
          <span>Data Privacy &amp; Role Isolation</span>
        </div>
        <ul className="space-y-1.5 text-xs text-[#4B574B]">
          <li>
            • MandiSetu does not collect Aadhaar numbers, bank passwords, or
            public GPS coordinates.
          </li>
          <li>
            • Individual farmer pledges are visible only to the farmer and their
            assigned FPO Manager—never to buyers.
          </li>
          <li>
            • All order events and settlement entries are append-only and
            auditable.
          </li>
        </ul>
      </section>
    </div>
  );
}
