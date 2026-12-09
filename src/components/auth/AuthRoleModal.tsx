"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import type { UserRole } from "@/domain/types";
import { getFirebaseClient } from "@/lib/firebase/client";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export function AuthRoleModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { actor, firebaseConfigured, switchDemoRole, refreshSession, t } =
    useAppContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("farmer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFirebaseEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const fb = getFirebaseClient();
      if (!fb.configured || !fb.auth) {
        setError("Firebase Client SDK keys are not configured.");
        return;
      }
      const cred = await signInWithEmailAndPassword(fb.auth, email, password);
      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "firebase",
          idToken,
          role: selectedRole === "admin" ? "farmer" : selectedRole,
        }),
      });
      if (!res.ok) {
        setError("Failed to establish verified server session.");
        return;
      }
      await refreshSession();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Firebase sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      const fb = getFirebaseClient();
      if (!fb.configured || !fb.auth) {
        setError("Firebase Client SDK keys are not configured.");
        return;
      }
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(fb.auth, provider);
      const idToken = await cred.user.getIdToken();
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "firebase",
          idToken,
          role: selectedRole === "admin" ? "farmer" : selectedRole,
        }),
      });
      await refreshSession();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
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
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDemoSwitch = async (role: UserRole) => {
    setBusy(true);
    setError(null);
    try {
      await switchDemoRole(role);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E4DFD0] bg-[#FAF8F3] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
            <h2 id="auth-modal-title" className="text-lg font-bold text-[#153F18]">
              {firebaseConfigured ? t.roles.signInFirebase : "Demo Sandbox Role Switcher"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.forms.cancel}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8D3C4] bg-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 rounded-xl border border-[#D6E6D6] bg-[#EBF3EB] p-3 text-xs text-[#153F18]">
          Active Session: <strong>{actor?.displayName ?? "Guest"}</strong> (
          {actor?.role ?? "farmer"} •{" "}
          {actor?.authProvider === "firebase"
            ? "Firebase Verified"
            : "Demo Sandbox Cookie"}
          )
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-900"
          >
            {error}
          </div>
        )}

        {firebaseConfigured ? (
          <form onSubmit={handleFirebaseEmailLogin} className="mt-4 space-y-3">
            <div>
              <label htmlFor="fb-role" className="block text-sm font-medium">
                Account Role (initial registration)
              </label>
              <select
                id="fb-role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              >
                <option value="farmer">{t.roles.farmer}</option>
                <option value="fpo_manager">{t.roles.fpo_manager}</option>
                <option value="buyer">{t.roles.buyer}</option>
              </select>
            </div>
            <div>
              <label htmlFor="fb-email" className="block text-sm font-medium">
                Email
              </label>
              <input
                id="fb-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fb-pass" className="block text-sm font-medium">
                Password
              </label>
              <input
                id="fb-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-xl bg-[#1B5E20] px-4 text-sm font-semibold text-white hover:bg-[#144718]"
            >
              {t.roles.signInFirebase}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-4 text-sm font-semibold text-[#182218]"
            >
              Continue with Google (Firebase Auth)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="min-h-[44px] w-full rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-medium text-red-900"
            >
              {t.roles.signOut}
            </button>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-[#4B574B]">
              Firebase environment keys are not configured in this runtime, so
              role switching uses an HMAC-signed HttpOnly{" "}
              <strong>Demo Sandbox</strong> session cookie. In production, real
              Firebase Auth ID tokens and RTDB security rules enforce access.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["farmer", "fpo_manager", "buyer", "admin"] as UserRole[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSwitch(r)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                      actor?.role === r
                        ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                        : "border-[#D8D3C4] bg-white text-[#182218] hover:bg-[#EBF3EB]"
                    }`}
                  >
                    {t.roles[r]}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        <div className="mt-4 border-t border-[#E4DFD0] pt-3 flex items-center justify-between text-xs font-bold text-[#1B5E20]">
          <Link href="/account" onClick={onClose} className="hover:underline">
            Manage Account →
          </Link>
          <Link href="/login" onClick={onClose} className="hover:underline">
            Switch Account / Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
