"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  KeyRound,
  ShieldCheck,
  Store,
  Users,
  Wheat,
} from "lucide-react";
import type { LocaleCode, UserRole } from "@/domain/types";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import {
  getFirebaseClient,
  initFirebaseAnalyticsIfSupported,
} from "@/lib/firebase/client";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { LANGUAGES } from "@/lib/i18n/translations";
import "./login.css";

type SelectableRole = Exclude<UserRole, "admin">;

const ROLE_OPTIONS: Array<{
  role: SelectableRole;
  label: string;
  goal: string;
  icon: typeof Wheat;
}> = [
  {
    role: "farmer",
    label: "Farmer",
    goal: "Compare net payouts & join FPO lots",
    icon: Wheat,
  },
  {
    role: "fpo_manager",
    label: "FPO Manager",
    goal: "Pool produce, accept offers & reconcile payouts",
    icon: Users,
  },
  {
    role: "buyer",
    label: "Buyer",
    goal: "Post requirements & bid on collective lots",
    icon: Store,
  },
];

function getRoleLandingRoute(role: UserRole): string {
  if (role === "fpo_manager") return "/fpo";
  if (role === "buyer") return "/buyers";
  return "/";
}

export default function LoginPage() {
  const router = useRouter();
  const {
    locale,
    setLocale,
    t,
    firebaseConfigured,
    refreshSession,
    switchDemoRole,
  } = useAppContext();

  const [view, setView] = useState<"signin" | "signup">("signin");
  const [selectedRole, setSelectedRole] = useState<SelectableRole>("farmer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [district, setDistrict] = useState("Pune");

  const [marketPulse, setMarketPulse] = useState<{
    market: string;
    commodity: string;
    priceRupees: number | null;
    unit: string;
    observedOn: string | null;
    source: string | null;
    isDemo: boolean;
  }>({
    market: "Lasalgaon",
    commodity: "Onion",
    priceRupees: null,
    unit: "quintal",
    observedOn: null,
    source: null,
    isDemo: false,
  });

  const [clientReady, setClientReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSignUp = view === "signup";

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/markets/prices?commodityId=onion&pageSize=1", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          records?: Array<{
            marketName: string;
            commodityId: string;
            modalPricePaise: number;
            unit: string;
            observedOn: string;
            provider: string;
            isDemo: boolean;
          }>;
        };
        const first = data.records?.[0];
        if (first && active) {
          setMarketPulse({
            market: first.marketName,
            commodity:
              first.commodityId.charAt(0).toUpperCase() + first.commodityId.slice(1),
            priceRupees: Math.round(first.modalPricePaise / 100),
            unit: first.unit,
            observedOn: first.observedOn,
            source: first.provider,
            isDemo: first.isDemo,
          });
        }
      } catch {
        // Keep unavailable fallback when market feed is unreachable
      }
    })();

    const fb = getFirebaseClient();
    setClientReady(fb.configured);
    if (fb.initError) {
      setErrorMsg(fb.initError);
      return () => {
        active = false;
      };
    }
    if (!fb.configured || !fb.auth) {
      return () => {
        active = false;
      };
    }
    void initFirebaseAnalyticsIfSupported();
    const unsub = onAuthStateChanged(fb.auth, (user) => {
      setFbUser(user);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const finishLoginAndRedirect = async (
    user: User,
    chosenName: string,
    chosenRole: SelectableRole
  ) => {
    let landingRole: UserRole = chosenRole;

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
          district: district.trim() || "Pune",
          preferredLocale: locale,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: { message?: string } };
        throw new Error(
          err.error?.message ?? "Failed to verify session with server."
        );
      }
      const data = (await res.json()) as { actor?: { role?: UserRole } | null };
      if (data.actor?.role) {
        landingRole = data.actor.role;
      }
      await refreshSession();
    } else {
      await switchDemoRole(chosenRole);
    }

    router.push(getRoleLandingRoute(landingRole));
  };

  const handleAuthSubmit = async (
    e: React.FormEvent,
    submitMode: "signin" | "signup"
  ) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (submitMode === "signup" && password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) {
      await switchDemoRole(selectedRole);
      router.push(getRoleLandingRoute(selectedRole));
      return;
    }

    setBusy(true);
    try {
      if (submitMode === "signup") {
        const cred = await createUserWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        const finalName = displayName.trim() || "MandiSetu Member";
        await updateProfile(cred.user, { displayName: finalName });
        setStatusMsg("Account created! Signing you in...");
        await finishLoginAndRedirect(cred.user, finalName, selectedRole);
      } else {
        const cred = await signInWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        setStatusMsg("Signed in! Opening your workspace...");
        await finishLoginAndRedirect(
          cred.user,
          cred.user.displayName || displayName,
          selectedRole
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      if (msg.includes("auth/email-already-in-use")) {
        setView("signin");
        setStatusMsg(
          "An account with this email already exists — switched to Login so you can sign in."
        );
      } else if (
        msg.includes("auth/invalid-credential") ||
        msg.includes("auth/wrong-password") ||
        msg.includes("auth/user-not-found")
      ) {
        setErrorMsg("Incorrect email or password. Please check your credentials or create an account.");
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) return;
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(fb.auth, provider);
      await finishLoginAndRedirect(
        cred.user,
        cred.user.displayName || "MandiSetu User",
        selectedRole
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

  const handleQuickPreviewEnter = async (role: SelectableRole) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await switchDemoRole(role);
      router.push(getRoleLandingRoute(role));
    } finally {
      setBusy(false);
    }
  };

  const renderRolePills = (prefix: string) => (
    <div className="space-y-1.5">
      <span className="block text-xs font-bold text-[#2A382A]">
        Select Role
      </span>
      <div className="grid grid-cols-3 gap-1.5">
        {ROLE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selectedRole === opt.role;
          return (
            <button
              key={`${prefix}-${opt.role}`}
              type="button"
              onClick={() => setSelectedRole(opt.role)}
              aria-pressed={active}
              className={`flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                active
                  ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                  : "border-[#D8D3C4] bg-[#FAF8F3] text-[#182218] hover:bg-[#EBF3EB]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.roles[opt.role]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? ROLE_OPTIONS[0]!;

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#182218] flex flex-col justify-between">
      {/* Compact Header (No unauthenticated Dashboard bypass) */}
      <header className="w-full px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B5E20] text-white shadow-sm">
              <Wheat className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-lg font-extrabold text-[#153F18]">
                {t.brandName}
              </span>
              <span className="block text-xs text-[#4B574B]">
                {t.brandTagline}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <Globe
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#1B5E20]"
                aria-hidden="true"
              />
              <label htmlFor="login-locale-select" className="sr-only">
                Select Language
              </label>
              <select
                id="login-locale-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                className="min-h-[42px] rounded-xl border border-[#D8D3C4] bg-white pl-9 pr-3 text-xs font-semibold"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Double-Panel Sliding Auth Card */}
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-4"
      >
        <h1 className="sr-only">MandiSetu Sign In and Create Account</h1>

        {statusMsg && (
          <div
            role="status"
            className="mb-4 flex w-full items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-950"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 flex w-full items-center gap-2 rounded-2xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Mobile Mode Tabs */}
        <div className="mb-3 flex w-full gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setView("signin")}
            className={`min-h-[44px] flex-1 rounded-xl text-sm font-bold ${
              !isSignUp
                ? "bg-[#1B5E20] text-white"
                : "border border-[#D8D3C4] bg-white text-[#182218]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setView("signup")}
            className={`min-h-[44px] flex-1 rounded-xl text-sm font-bold ${
              isSignUp
                ? "bg-[#1B5E20] text-white"
                : "border border-[#D8D3C4] bg-white text-[#182218]"
            }`}
          >
            Create Account
          </button>
        </div>

        <div
          className={`auth-stage ${
            isSignUp ? "is-signup" : ""
          } w-full rounded-3xl border border-[#E4DFD0] bg-white shadow-xl`}
        >
          {/* Desktop Sign In Form (Left Half) */}
          <section
            aria-hidden={isSignUp}
            inert={isSignUp}
            className="auth-panel auth-panel-signin p-6 sm:p-8"
          >
            <div className="space-y-3.5">
              <div className="ms-tabs hidden md:flex" role="tablist" aria-label="Account access">
                <button
                  type="button"
                  role="tab"
                  tabIndex={isSignUp ? -1 : 0}
                  aria-selected={!isSignUp}
                  className={!isSignUp ? "active" : ""}
                  onClick={() => {
                    setErrorMsg(null);
                    setStatusMsg(null);
                    setView("signin");
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  tabIndex={isSignUp ? -1 : 0}
                  aria-selected={isSignUp}
                  className={isSignUp ? "active" : ""}
                  onClick={() => {
                    setErrorMsg(null);
                    setStatusMsg(null);
                    setView("signup");
                  }}
                >
                  Create Account
                </button>
              </div>

              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#236B3C]">
                  Welcome Back
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#173C28]">
                  Good to see you.
                </h2>
                <p className="mt-0.5 text-xs text-[#4B574B]">
                  {activeRoleMeta.label}: {activeRoleMeta.goal}
                </p>
              </div>

              {clientReady && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                    <span>Continue with Google</span>
                  </button>
                  <div className="flex items-center gap-2 text-[11px] text-[#4B574B]">
                    <span className="h-px flex-1 bg-[#ECE7DA]" />
                    <span>or use your email address</span>
                    <span className="h-px flex-1 bg-[#ECE7DA]" />
                  </div>
                </>
              )}

              <form
                onSubmit={(e) => void handleAuthSubmit(e, "signin")}
                className="space-y-3"
              >
                {renderRolePills("si")}

                <div>
                  <label htmlFor="si-email" className="block text-xs font-semibold">
                    Email
                  </label>
                  <input
                    id="si-email"
                    type="email"
                    required
                    tabIndex={isSignUp ? -1 : 0}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="si-pass" className="block text-xs font-semibold">
                    Password
                  </label>
                  <input
                    id="si-pass"
                    type="password"
                    required
                    minLength={6}
                    tabIndex={isSignUp ? -1 : 0}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  {clientReady ? (
                    <button
                      type="button"
                      tabIndex={isSignUp ? -1 : 0}
                      onClick={() => void handlePasswordReset()}
                      className="inline-flex items-center gap-1 font-semibold text-[#1B5E20] hover:underline"
                    >
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      <span>Forgot password?</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    tabIndex={isSignUp ? -1 : 0}
                    onClick={() => setView("signup")}
                    className="font-bold text-[#1B5E20] hover:underline md:hidden"
                  >
                    Create Account →
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  tabIndex={isSignUp ? -1 : 0}
                  className="min-h-[46px] w-full rounded-full bg-[#1B5E20] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-[#144718] disabled:opacity-50"
                >
                  {busy ? t.forms.loading : "Sign In"}
                </button>

                <p className="text-center text-xs text-[#4B574B]">
                  New to MandiSetu?{" "}
                  <button
                    type="button"
                    tabIndex={isSignUp ? -1 : 0}
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg(null);
                      setView("signup");
                    }}
                    className="font-bold text-[#1B5E20] hover:underline"
                  >
                    Create Account
                  </button>
                </p>
              </form>

              {!firebaseConfigured && (
                <div className="border-t border-[#ECE7DA] pt-3">
                  <p className="text-[11px] font-bold text-[#4B574B] text-center mb-2">
                    Instant Role Preview
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ROLE_OPTIONS.map((r) => (
                      <button
                        key={`prev-si-${r.role}`}
                        type="button"
                        tabIndex={isSignUp ? -1 : 0}
                        onClick={() => void handleQuickPreviewEnter(r.role)}
                        className="min-h-[38px] rounded-lg border border-[#D8D3C4] bg-[#FAF8F3] px-2 text-[11px] font-bold text-[#153F18] hover:bg-[#EBF3EB]"
                      >
                        {t.roles[r.role]} →
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="ms-security">
                <span>Secure access</span>
                <span>Privacy first</span>
                <span>Made for agriculture</span>
              </div>
            </div>
          </section>

          {/* Desktop Sign Up Form (Right Half) */}
          <section
            aria-hidden={!isSignUp}
            inert={!isSignUp}
            className="auth-panel auth-panel-signup p-6 sm:p-8"
          >
            <div className="space-y-3">
              <div className="ms-tabs hidden md:flex" role="tablist" aria-label="Create account access">
                <button
                  type="button"
                  role="tab"
                  tabIndex={!isSignUp ? -1 : 0}
                  aria-selected={!isSignUp}
                  className={!isSignUp ? "active" : ""}
                  onClick={() => {
                    setErrorMsg(null);
                    setStatusMsg(null);
                    setView("signin");
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  tabIndex={!isSignUp ? -1 : 0}
                  aria-selected={isSignUp}
                  className={isSignUp ? "active" : ""}
                  onClick={() => {
                    setErrorMsg(null);
                    setStatusMsg(null);
                    setView("signup");
                  }}
                >
                  Create Account
                </button>
              </div>

              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#236B3C]">
                  Join MandiSetu
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#173C28]">
                  Let&apos;s get started.
                </h2>
                <p className="mt-0.5 text-xs text-[#4B574B]">
                  {activeRoleMeta.label}: {activeRoleMeta.goal}
                </p>
              </div>

              {clientReady && (
                <button
                  type="button"
                  disabled={busy}
                  tabIndex={!isSignUp ? -1 : 0}
                  onClick={() => void handleGoogleSignIn()}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                  <span>Sign Up with Google</span>
                </button>
              )}

              <form
                onSubmit={(e) => void handleAuthSubmit(e, "signup")}
                className="space-y-2.5"
              >
                {renderRolePills("su")}

                <div>
                  <label htmlFor="su-name" className="block text-xs font-semibold">
                    Full Name / Organization
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="su-name"
                      type="text"
                      required
                      tabIndex={!isSignUp ? -1 : 0}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ramesh Patil / Sahyadri FPO"
                      className="min-h-[42px] flex-1 rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                    <VoiceMicButton
                      ariaLabel="Speak your name"
                      onTranscript={(txt) => setDisplayName(txt)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="su-district"
                      className="block text-xs font-semibold"
                    >
                      District
                    </label>
                    <input
                      id="su-district"
                      type="text"
                      tabIndex={!isSignUp ? -1 : 0}
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="su-email"
                      className="block text-xs font-semibold"
                    >
                      Email address
                    </label>
                    <input
                      id="su-email"
                      type="email"
                      required
                      tabIndex={!isSignUp ? -1 : 0}
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label htmlFor="su-pass" className="block text-xs font-semibold">
                      Password
                    </label>
                    <input
                      id="su-pass"
                      type="password"
                      required
                      minLength={6}
                      tabIndex={!isSignUp ? -1 : 0}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="su-confirm-pass"
                      className="block text-xs font-semibold"
                    >
                      Confirm password
                    </label>
                    <input
                      id="su-confirm-pass"
                      type="password"
                      required
                      minLength={6}
                      tabIndex={!isSignUp ? -1 : 0}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  tabIndex={!isSignUp ? -1 : 0}
                  className="min-h-[46px] w-full rounded-full bg-[#1B5E20] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-[#144718] disabled:opacity-50"
                >
                  {busy ? t.forms.loading : "Create Account"}
                </button>

                <p className="text-center text-xs text-[#4B574B]">
                  Already registered?{" "}
                  <button
                    type="button"
                    tabIndex={!isSignUp ? -1 : 0}
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg(null);
                      setView("signin");
                    }}
                    className="font-bold text-[#1B5E20] hover:underline"
                  >
                    Login
                  </button>
                </p>
              </form>

              {fbUser && (
                <p className="text-center text-xs text-[#4B574B]">
                  Signed in as <strong>{fbUser.email}</strong>.{" "}
                  <Link href="/account" className="font-bold text-[#1B5E20] underline">
                    Account →
                  </Link>
                </p>
              )}

              <div className="ms-security">
                <span>Secure access</span>
                <span>Privacy first</span>
                <span>Made for agriculture</span>
              </div>
            </div>
          </section>

          {/* Desktop Sliding Overlay Panel (Smooth left <-> right sweep) */}
          <div className="auth-overlay-container hidden md:block">
            <div className="auth-overlay-track">
              <div className="auth-hero-bg absolute inset-0" aria-hidden="true" />

              {/* Overlay Left Half — visible during Sign Up */}
              <div
                aria-hidden={!isSignUp}
                inert={!isSignUp}
                className="auth-overlay-left relative z-10 flex h-full w-1/2 flex-col justify-between p-9 text-left"
              >
                <div className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Wheat className="h-5 w-5 text-emerald-200" aria-hidden="true" />
                  <span>{t.brandName}</span>
                </div>

                <div className="ms-hero-content space-y-3" key={`hero-left-${view}`}>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200">
                    Agriculture · Intelligence · Community
                  </span>
                  <h2 className="text-3xl font-extrabold leading-tight">
                    Grow together.
                    <br />
                    Sell smarter.
                  </h2>
                  <p className="text-xs leading-relaxed text-emerald-100">
                    Join farmers, FPO managers, and reviewed buyers building a
                    more transparent market.
                  </p>
                  <div className="grid gap-1.5 pt-1 text-xs text-emerald-50">
                    <span>• Market price intelligence</span>
                    <span>• Net realisation after costs</span>
                    <span>• FPO collective lot pooling</span>
                  </div>
                  <button
                    type="button"
                    tabIndex={!isSignUp ? -1 : 0}
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg(null);
                      setView("signin");
                    }}
                    className="mt-3 min-h-[42px] rounded-full border-2 border-white px-7 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-white hover:text-[#153F18] transition-colors"
                  >
                    Login
                  </button>
                </div>

                <div className="ms-market-card text-white">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-emerald-100">
                    <span>MARKET PULSE</span>
                    <span className="text-emerald-300">●</span>
                  </div>
                  <p className="mt-2 text-sm font-bold">
                    {marketPulse.market} · {marketPulse.commodity}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums">
                    {marketPulse.priceRupees !== null
                      ? `₹${marketPulse.priceRupees.toLocaleString("en-IN")}`
                      : "Price unavailable"}
                    {marketPulse.priceRupees !== null && (
                      <span className="ml-1 text-xs font-normal text-emerald-100">
                        / {marketPulse.unit}
                      </span>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-emerald-100">
                    <span>
                      {marketPulse.isDemo
                        ? "DEMO DATA"
                        : marketPulse.source ?? "Source unavailable"}
                    </span>
                    <span>{marketPulse.observedOn ?? "Date unavailable"}</span>
                  </div>
                  <Link
                    href="/markets"
                    tabIndex={!isSignUp ? -1 : 0}
                    className="mt-2 inline-block text-xs font-semibold text-white underline-offset-2 hover:underline"
                  >
                    Explore markets ↗
                  </Link>
                </div>
              </div>

              {/* Overlay Right Half — visible during Sign In */}
              <div
                aria-hidden={isSignUp}
                inert={isSignUp}
                className="auth-overlay-right relative z-10 flex h-full w-1/2 flex-col justify-between p-9 text-left"
              >
                <div className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Wheat className="h-5 w-5 text-emerald-200" aria-hidden="true" />
                  <span>{t.brandName}</span>
                </div>

                <div className="ms-hero-content space-y-3" key={`hero-right-${view}`}>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200">
                    Agriculture · Intelligence · Community
                  </span>
                  <h2 className="text-3xl font-extrabold leading-tight">
                    Better markets.
                    <br />
                    Better returns.
                  </h2>
                  <p className="text-xs leading-relaxed text-emerald-100">
                    Your agricultural netback opportunities, FPO collective lots,
                    and buyer offers in one place.
                  </p>
                  <div className="grid gap-1.5 pt-1 text-xs text-emerald-50">
                    <span>• Market price intelligence</span>
                    <span>• Net realisation after costs</span>
                    <span>• FPO collective lot pooling</span>
                  </div>
                  <button
                    type="button"
                    tabIndex={isSignUp ? -1 : 0}
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg(null);
                      setView("signup");
                    }}
                    className="mt-3 min-h-[42px] rounded-full border-2 border-white px-7 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-white hover:text-[#153F18] transition-colors"
                  >
                    Create Account
                  </button>
                </div>

                <div className="ms-market-card text-white">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.14em] text-emerald-100">
                    <span>MARKET PULSE</span>
                    <span className="text-emerald-300">●</span>
                  </div>
                  <p className="mt-2 text-sm font-bold">
                    {marketPulse.market} · {marketPulse.commodity}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums">
                    {marketPulse.priceRupees !== null
                      ? `₹${marketPulse.priceRupees.toLocaleString("en-IN")}`
                      : "Price unavailable"}
                    {marketPulse.priceRupees !== null && (
                      <span className="ml-1 text-xs font-normal text-emerald-100">
                        / {marketPulse.unit}
                      </span>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-emerald-100">
                    <span>
                      {marketPulse.isDemo
                        ? "DEMO DATA"
                        : marketPulse.source ?? "Source unavailable"}
                    </span>
                    <span>{marketPulse.observedOn ?? "Date unavailable"}</span>
                  </div>
                  <Link
                    href="/markets"
                    tabIndex={isSignUp ? -1 : 0}
                    className="mt-2 inline-block text-xs font-semibold text-white underline-offset-2 hover:underline"
                  >
                    Explore markets ↗
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Concise 3-Role Footer Summary */}
        <p className="mt-4 text-center text-xs text-[#4B574B]">
          1 · Farmer (net payout) → 2 · FPO Manager (collective bulk lots) → 3 ·
          Buyer (transparent offers &amp; settlement)
        </p>
      </main>
    </div>
  );
}
