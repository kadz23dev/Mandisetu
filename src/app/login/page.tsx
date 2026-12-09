"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { ref, set } from "firebase/database";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import type { UserRole } from "@/domain/types";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import {
  getFirebaseClient,
  initFirebaseAnalyticsIfSupported,
} from "@/lib/firebase/client";
import { isFirebaseClientConfigured } from "@/lib/firebase/config";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function LoginPage() {
  const router = useRouter();
  const { locale, t, actor, firebaseConfigured, refreshSession, switchDemoRole } =
    useAppContext();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [district, setDistrict] = useState("Pune");
  const [role, setRole] = useState<Exclude<UserRole, "admin">>("farmer");

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [clientReady, setClientReady] = useState(isFirebaseClientConfigured());

  useEffect(() => {
    const fb = getFirebaseClient();
    setClientReady(fb.configured);
    if (fb.dbUrlWarning) {
      setErrorMsg(fb.dbUrlWarning);
    }
    if (fb.initError) {
      setErrorMsg(`Firebase configuration warning: ${fb.initError}`);
      return;
    }
    if (!fb.configured || !fb.auth) return;
    void initFirebaseAnalyticsIfSupported();
    const unsub = onAuthStateChanged(fb.auth, (user) => {
      setFbUser(user);
    });
    return () => unsub();
  }, []);

  const syncServerAndRtdbProfile = async (
    user: User,
    chosenName: string,
    chosenRole: Exclude<UserRole, "admin">
  ) => {
    const fb = getFirebaseClient();
    // Write user profile to RTDB when database rules allow own uid
    if (fb.database) {
      try {
        await set(ref(fb.database, `users/${user.uid}`), {
          uid: user.uid,
          displayName: chosenName || user.displayName || user.email || "Farmer",
          role: chosenRole,
          district,
          preferredLocale: locale,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // RTDB rules may reject if rules aren't published yet; continue safely
      }
    }

    if (firebaseConfigured) {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "firebase",
          idToken,
          role: chosenRole,
          displayName: chosenName || user.displayName || undefined,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: { message?: string } };
        throw new Error(
          err.error?.message ?? "Failed to create verified server session."
        );
      }
      await refreshSession();
      setStatusMsg("Signed in with verified Firebase session.");
    } else {
      setStatusMsg(
        "Firebase Client Authentication succeeded! Note: Server-side Firebase Admin keys (FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY) are not yet configured in environment variables, so API mutations still run in Demo Sandbox mode."
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) {
      setErrorMsg(
        "Firebase Web SDK environment variables are not configured in this deployment."
      );
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        const finalName = displayName.trim() || "Farmer";
        await updateProfile(cred.user, { displayName: finalName });
        await syncServerAndRtdbProfile(cred.user, finalName, role);
      } else {
        const cred = await signInWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        await syncServerAndRtdbProfile(
          cred.user,
          cred.user.displayName || displayName,
          role
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) {
      setErrorMsg("Firebase Web SDK is not configured.");
      return;
    }
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(fb.auth, provider);
      await syncServerAndRtdbProfile(
        cred.user,
        cred.user.displayName || "MandiSetu User",
        role
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Google Sign-In failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!email.trim()) {
      setErrorMsg("Enter your email address first to send a password reset link.");
      return;
    }
    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) return;
    setBusy(true);
    try {
      await sendPasswordResetEmail(fb.auth, email.trim());
      setStatusMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const fb = getFirebaseClient();
      if (fb.configured && fb.auth) {
        await signOut(fb.auth);
      }
      await fetch("/api/auth/session", { method: "DELETE" });
      await refreshSession();
      setStatusMsg("Signed out cleanly.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#153F18]">
            {t.roles.signInFirebase} — MandiSetu
          </h2>
          <p className="mt-1 text-sm text-[#4B574B]">
            Secure role-based access for Farmers, FPO Managers, and Buyers powered
            by Firebase Authentication &amp; Realtime Database rules.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            clientReady
              ? "bg-emerald-100 text-emerald-950"
              : "bg-amber-100 text-amber-950"
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>
            {clientReady
              ? "Firebase Client Ready (mandisetu-prod)"
              : "Demo Sandbox Only"}
          </span>
        </span>
      </div>

      {/* Active session summary */}
      <div className="rounded-2xl border border-[#DCE5DC] bg-[#F3F8F3] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-[#153F18]">
          <p>
            <strong>Server Session:</strong>{" "}
            {actor?.displayName ?? "None"} ({actor?.role ?? "guest"} •{" "}
            {actor?.authProvider === "firebase"
              ? "Firebase Verified"
              : "Demo Sandbox"}
            )
          </p>
          {fbUser && (
            <p className="mt-0.5 text-xs text-[#4B574B]">
              Firebase User: {fbUser.email ?? fbUser.uid}
            </p>
          )}
        </div>
        {(fbUser || actor?.authProvider === "firebase") && (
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

      {statusMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p>{statusMsg}</p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-2 inline-flex min-h-[38px] items-center rounded-lg bg-[#1B5E20] px-3 text-xs font-bold text-white"
            >
              Go to Dashboard →
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Firebase Auth Card */}
        <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex gap-2 border-b border-[#ECE7DA] pb-4">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${
                mode === "signin"
                  ? "bg-[#1B5E20] text-white"
                  : "bg-[#FAF8F3] text-[#182218] border border-[#D8D3C4]"
              }`}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${
                mode === "signup"
                  ? "bg-[#1B5E20] text-white"
                  : "bg-[#FAF8F3] text-[#182218] border border-[#D8D3C4]"
              }`}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Create Account</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-role" className="block text-sm font-semibold">
                Account Role
              </label>
              <select
                id="login-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as Exclude<UserRole, "admin">)
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="farmer">{t.roles.farmer}</option>
                <option value="fpo_manager">{t.roles.fpo_manager}</option>
                <option value="buyer">{t.roles.buyer}</option>
              </select>
            </div>

            {mode === "signup" && (
              <>
                <div>
                  <label
                    htmlFor="login-name"
                    className="block text-sm font-semibold"
                  >
                    Full Name / Organization (Voice Typing Supported)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="login-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Ramesh Patil"
                      className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                    />
                    <VoiceMicButton
                      ariaLabel="Speak your name"
                      onTranscript={(txt) => setDisplayName(txt)}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-district"
                    className="block text-sm font-semibold"
                  >
                    District / Area (Voice Typing Supported)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="login-district"
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                    />
                    <VoiceMicButton
                      ariaLabel="Speak your district"
                      onTranscript={(txt) => setDistrict(txt)}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy || !clientReady}
              className="min-h-[48px] w-full rounded-xl bg-[#1B5E20] px-5 text-sm font-bold text-white hover:bg-[#144718] disabled:opacity-50"
            >
              {busy
                ? t.forms.loading
                : mode === "signup"
                  ? "Create Firebase Account"
                  : "Sign In with Email"}
            </button>
          </form>

          <div className="mt-4 space-y-2.5 border-t border-[#ECE7DA] pt-4">
            <button
              type="button"
              disabled={busy || !clientReady}
              onClick={() => void handleGoogleSignIn()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-sm font-bold text-[#182218] hover:bg-[#FAF8F3] disabled:opacity-50"
            >
              <span>Continue with Google (Firebase Auth)</span>
            </button>

            {mode === "signin" && (
              <button
                type="button"
                disabled={busy || !clientReady}
                onClick={() => void handlePasswordReset()}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Forgot password? Send Firebase reset email</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Security & Demo Sandbox Info */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
            <h3 className="text-base font-extrabold text-[#153F18]">
              Security Guarantees
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4B574B]">
              <li>
                • <strong>No Aadhaar or sensitive bank credentials</strong> are
                collected.
              </li>
              <li>
                • <strong>Server-side verification:</strong> Firebase ID tokens
                are verified by Firebase Admin SDK before writing to protected
                FPO/settlement paths.
              </li>
              <li>
                • <strong>RTDB Isolation:</strong> <code>database.rules.json</code>{" "}
                blocks cross-farmer pledge reads and prevents buyers from
                self-verifying.
              </li>
            </ul>
          </div>

          {!firebaseConfigured && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-amber-950">
                Demo Sandbox Quick Switch
              </h3>
              <p className="mt-1 text-xs text-amber-900">
                Because Firebase Admin Service Account keys are not yet set in
                server environment variables, you can also test all role views
                using the signed Demo Sandbox cookie:
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(["farmer", "fpo_manager", "buyer", "admin"] as UserRole[]).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={async () => {
                        await switchDemoRole(r);
                        setStatusMsg(`Switched Demo Sandbox role to ${t.roles[r]}.`);
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                        actor?.role === r
                          ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                          : "border-amber-300 bg-white text-[#182218]"
                      }`}
                    >
                      {t.roles[r]}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
