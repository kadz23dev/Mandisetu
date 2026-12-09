"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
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
import type { ApprovalStatus, LocaleCode, UserRole } from "@/domain/types";
import { MandiSetuLogo } from "@/components/brand/MandiSetuLogo";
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

function getRoleLandingRoute(
  role: UserRole,
  approvalStatus?: ApprovalStatus
): string {
  if (
    approvalStatus === "pending_fpo_approval" ||
    approvalStatus === "pending_buyer_review"
  ) {
    return "/pending-approval";
  }
  if (role === "admin") return "/admin";
  if (role === "fpo_manager") return "/fpo";
  if (role === "buyer") return "/buyers";
  return "/";
}

export default function LoginPage() {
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
  const [orgName, setOrgName] = useState("");
  const district = "Pune";

  const [clientReady, setClientReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const redirectProcessedRef = useRef(false);
  const authInFlightRef = useRef(false);

  const isSignUp = view === "signup";

  useEffect(() => {
    let active = true;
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
    const auth = fb.auth;

    if (!redirectProcessedRef.current) {
      redirectProcessedRef.current = true;
      void (async () => {
        try {
          const redirectRes = await getRedirectResult(auth);
          if (redirectRes?.user && active) {
            authInFlightRef.current = true;
            setBusy(true);
            setStatusMsg("Verifying secure session with server...");
            const savedRole = sessionStorage.getItem("mandisetu_pending_role");
            const savedOrg = sessionStorage.getItem("mandisetu_pending_org");
            sessionStorage.removeItem("mandisetu_pending_role");
            sessionStorage.removeItem("mandisetu_pending_org");
            const resolvedRole: SelectableRole =
              savedRole === "fpo_manager" || savedRole === "buyer"
                ? savedRole
                : "farmer";
            if (savedOrg) {
              setOrgName(savedOrg);
            }
            const idToken = await redirectRes.user.getIdToken(true);
            const currentLocale =
              typeof document !== "undefined" && document.documentElement.lang
                ? document.documentElement.lang
                : "mr";
            const res = await fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "firebase",
                idToken,
                role: resolvedRole,
                displayName: redirectRes.user.displayName || undefined,
                district,
                preferredLocale: currentLocale,
                ...(resolvedRole === "fpo_manager"
                  ? {
                      fpoApplication: {
                        orgName:
                          savedOrg?.trim() ||
                          `${redirectRes.user.displayName || "Applicant"} FPO`,
                        district,
                      },
                    }
                  : {}),
                ...(resolvedRole === "buyer"
                  ? {
                      buyerApplication: {
                        businessName:
                          savedOrg?.trim() ||
                          `${redirectRes.user.displayName || "Applicant"} Traders`,
                        district,
                      },
                    }
                  : {}),
              }),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                actor?: { role?: UserRole; approvalStatus?: ApprovalStatus } | null;
              };
              setStatusMsg("Signed in! Opening your workspace...");
              await refreshSession();
              window.location.assign(
                getRoleLandingRoute(
                  data.actor?.role ?? resolvedRole,
                  data.actor?.approvalStatus
                )
              );
            } else {
              setStatusMsg(null);
              const err = (await res.json()) as { error?: { message?: string } };
              setErrorMsg(err.error?.message ?? "Failed to create server session.");
            }
          }
        } catch (err) {
          if (active) {
            setStatusMsg(null);
            setErrorMsg(
              err instanceof Error ? err.message : "Google redirect sign-in failed."
            );
          }
        } finally {
          authInFlightRef.current = false;
          if (active) setBusy(false);
        }
      })();
    }

    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [refreshSession]);

  const finishLoginAndRedirect = async (
    user: User,
    chosenName: string,
    chosenRole: SelectableRole
  ) => {
    let landingRole: UserRole = chosenRole;
    let landingApproval: ApprovalStatus | undefined;
    const idToken = await user.getIdToken(true);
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
        ...(chosenRole === "fpo_manager"
          ? {
              fpoApplication: {
                orgName: orgName.trim() || `${chosenName || "Applicant"} FPO`,
                district: district.trim() || "Pune",
              },
            }
          : {}),
        ...(chosenRole === "buyer"
          ? {
              buyerApplication: {
                businessName: orgName.trim() || `${chosenName || "Applicant"} Traders`,
                district: district.trim() || "Pune",
              },
            }
          : {}),
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        actor?: { role?: UserRole; approvalStatus?: ApprovalStatus } | null;
      };
      if (data.actor?.role) {
        landingRole = data.actor.role;
      }
      landingApproval = data.actor?.approvalStatus;
      setStatusMsg("Signed in! Opening your workspace...");
      await refreshSession();
      window.location.assign(getRoleLandingRoute(landingRole, landingApproval));
      return;
    }

    const err = (await res.json()) as { error?: { code?: string; message?: string } };
    if (res.status === 400 && !firebaseConfigured) {
      await switchDemoRole(chosenRole);
      window.location.assign(getRoleLandingRoute(chosenRole));
      return;
    }

    setStatusMsg(null);
    throw new Error(err.error?.message ?? "Failed to verify session with server.");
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
      window.location.assign(getRoleLandingRoute(selectedRole));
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
        setStatusMsg("Account created! Verifying secure session...");
        await finishLoginAndRedirect(cred.user, finalName, selectedRole);
      } else {
        const cred = await signInWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        setStatusMsg("Verifying secure session with server...");
        await finishLoginAndRedirect(
          cred.user,
          cred.user.displayName || displayName,
          selectedRole
        );
      }
    } catch (err) {
      setStatusMsg(null);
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

  const handleGoogleRedirectSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg("Redirecting to Google sign-in...");
    setShowRedirectFallback(false);
    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) return;
    authInFlightRef.current = true;
    setBusy(true);
    try {
      sessionStorage.setItem("mandisetu_pending_role", selectedRole);
      if (orgName.trim()) {
        sessionStorage.setItem("mandisetu_pending_org", orgName.trim());
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithRedirect(fb.auth, provider);
    } catch (err) {
      authInFlightRef.current = false;
      setStatusMsg(null);
      setErrorMsg(
        err instanceof Error ? err.message : "Google Redirect Sign-In failed."
      );
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (authInFlightRef.current) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setShowRedirectFallback(false);
    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) return;
    authInFlightRef.current = true;
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const cred = await signInWithPopup(fb.auth, provider);
      setStatusMsg("Verifying secure session with server...");
      await finishLoginAndRedirect(
        cred.user,
        cred.user.displayName || "MandiSetu User",
        selectedRole
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google Sign-In failed.";
      if (
        msg.includes("auth/popup-blocked") ||
        msg.includes("auth/operation-not-supported-in-this-environment") ||
        msg.includes("auth/cancelled-popup-request")
      ) {
        await handleGoogleRedirectSignIn();
        return;
      }
      setStatusMsg(null);
      if (msg.includes("auth/popup-closed-by-user")) {
        setShowRedirectFallback(true);
        setErrorMsg(
          "Google sign-in popup was closed before finishing. Try again or use full-page Google Redirect below."
        );
      } else if (msg.includes("auth/unauthorized-domain")) {
        setErrorMsg(
          "This domain is not authorized in Firebase Authentication. Add this domain under Firebase Console → Authentication → Settings → Authorized domains."
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      authInFlightRef.current = false;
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
      window.location.assign(getRoleLandingRoute(role));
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

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#182218] flex flex-col justify-between">
      {/* Compact Header (No unauthenticated Dashboard bypass) */}
      <header className="w-full px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <MandiSetuLogo
            brandName={t.brandName}
            brandTagline={t.brandTagline}
            size="sm"
          />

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
            className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
            {showRedirectFallback && (
              <button
                type="button"
                onClick={() => void handleGoogleRedirectSignIn()}
                className="min-h-[36px] rounded-xl bg-[#1B5E20] px-3 text-xs font-bold text-white hover:bg-[#144718]"
              >
                Use Google Redirect →
              </button>
            )}
          </div>
        )}

        {fbUser && (
          <div
            role="status"
            className="mb-4 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-950"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1B5E20]" aria-hidden="true" />
              <span>
                Signed in as <strong>{fbUser.email || fbUser.displayName}</strong>
              </span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setErrorMsg(null);
                void finishLoginAndRedirect(
                  fbUser,
                  fbUser.displayName || fbUser.email || "Member",
                  selectedRole
                )
                  .catch((err) => {
                    setErrorMsg(
                      err instanceof Error ? err.message : "Could not open workspace."
                    );
                  })
                  .finally(() => setBusy(false));
              }}
              className="min-h-[38px] rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718] disabled:opacity-50"
            >
              {busy ? t.forms.loading : "Continue to Workspace →"}
            </button>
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
            {t.authUi.signInBtn}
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
            {t.authUi.signUpTitle}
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
            className="auth-panel auth-panel-signin px-7 py-6 sm:px-10"
          >
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold text-[#173C28]">
                  {t.authUi.loginTitle}
                </h2>
              </div>

              {clientReady && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    tabIndex={isSignUp ? -1 : 0}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                    <span>{t.authUi.continueGoogle}</span>
                  </button>
                  <div className="flex items-center gap-2 text-[11px] text-[#4B574B]">
                    <span className="h-px flex-1 bg-[#ECE7DA]" />
                    <span>{t.authUi.orUseEmail}</span>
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
                    {t.authUi.email}
                  </label>
                  <input
                    id="si-email"
                    type="email"
                    required
                    tabIndex={isSignUp ? -1 : 0}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.authUi.email}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="si-pass" className="block text-xs font-semibold">
                    {t.authUi.password}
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
                    placeholder={t.authUi.password}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                  />
                </div>

                <div className="flex items-center justify-center text-xs">
                  {clientReady ? (
                    <button
                      type="button"
                      tabIndex={isSignUp ? -1 : 0}
                      onClick={() => void handlePasswordReset()}
                      className="inline-flex items-center gap-1 font-semibold text-[#4B574B] hover:text-[#1B5E20] hover:underline"
                    >
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      <span>{t.authUi.forgotPassword}</span>
                    </button>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  tabIndex={isSignUp ? -1 : 0}
                  className="mx-auto block min-h-[44px] w-full max-w-[240px] rounded-full bg-[#1B5E20] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-[#144718] disabled:opacity-50"
                >
                  {busy ? t.forms.loading : t.authUi.loginTitle}
                </button>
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
                        className="min-h-[36px] rounded-lg border border-[#D8D3C4] bg-[#FAF8F3] px-2 text-[11px] font-bold text-[#153F18] hover:bg-[#EBF3EB]"
                      >
                        {t.roles[r.role]} →
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Desktop Sign Up Form (Right Half) */}
          <section
            aria-hidden={!isSignUp}
            inert={!isSignUp}
            className="auth-panel auth-panel-signup px-7 py-6 sm:px-10"
          >
            <div className="space-y-3">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold text-[#173C28]">
                  {t.authUi.signUpBtn}
                </h2>
              </div>

              {clientReady && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    tabIndex={!isSignUp ? -1 : 0}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                    <span>{t.authUi.signUpGoogle}</span>
                  </button>
                  <div className="flex items-center gap-2 text-[11px] text-[#4B574B]">
                    <span className="h-px flex-1 bg-[#ECE7DA]" />
                    <span>{t.authUi.orUseEmail}</span>
                    <span className="h-px flex-1 bg-[#ECE7DA]" />
                  </div>
                </>
              )}

              <form
                onSubmit={(e) => void handleAuthSubmit(e, "signup")}
                className="space-y-2.5"
              >
                {renderRolePills("su")}

                <div>
                  <label htmlFor="su-name" className="block text-xs font-semibold">
                    {t.authUi.fullNameOrg}
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="su-name"
                      type="text"
                      required
                      tabIndex={!isSignUp ? -1 : 0}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Full name"
                      className="min-h-[40px] flex-1 rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                    <VoiceMicButton
                      ariaLabel="Speak your name"
                      onTranscript={(txt) => setDisplayName(txt)}
                    />
                  </div>
                </div>

                {selectedRole !== "farmer" && (
                  <div>
                    <label htmlFor="su-org" className="block text-xs font-semibold">
                      {selectedRole === "fpo_manager"
                        ? "FPO Organization Name (Approval Required)"
                        : "Business / Firm Name (Review Required)"}
                    </label>
                    <input
                      id="su-org"
                      type="text"
                      required
                      tabIndex={!isSignUp ? -1 : 0}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder={
                        selectedRole === "fpo_manager"
                          ? "e.g. Sahyadri Krishi FPO"
                          : "e.g. FreshChain Agri Traders"
                      }
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                )}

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
                    placeholder="Email address"
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                  />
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
                      placeholder="Password"
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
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
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E4DFD0] bg-[#FAF8F3] px-3 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  tabIndex={!isSignUp ? -1 : 0}
                  className="mx-auto mt-1 block min-h-[44px] w-full max-w-[240px] rounded-full bg-[#1B5E20] px-6 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-[#144718] disabled:opacity-50"
                >
                  {busy ? t.forms.loading : t.authUi.signUpBtn}
                </button>
              </form>

              {fbUser && (
                <p className="text-center text-xs text-[#4B574B]">
                  Signed in as <strong>{fbUser.email}</strong>.{" "}
                  <Link href="/account" className="font-bold text-[#1B5E20] underline">
                    Account →
                  </Link>
                </p>
              )}
            </div>
          </section>

          {/* Desktop Floating Inset Sliding Overlay Panel (SS 3 & 4 layout) */}
          <div className="auth-overlay-container hidden md:block">
            <div className="auth-overlay-frame">
              <div className="auth-overlay-track">
                <div className="auth-hero-bg absolute inset-0" aria-hidden="true" />

                {/* Overlay Left Half — visible during Sign Up */}
                <div
                  aria-hidden={!isSignUp}
                  inert={!isSignUp}
                  className="auth-overlay-left relative z-10 flex h-full w-1/2 flex-col items-center justify-center px-9 text-center"
                >
                  <div className="ms-hero-content space-y-4">
                    <h2 className="text-3xl font-extrabold">{t.authUi.welcomeBack}</h2>
                    <p className="mx-auto max-w-[260px] text-sm leading-relaxed text-emerald-100">
                      {t.authUi.welcomeDesc}
                    </p>
                    <button
                      type="button"
                      tabIndex={!isSignUp ? -1 : 0}
                      onClick={() => {
                        setErrorMsg(null);
                        setStatusMsg(null);
                        setView("signin");
                      }}
                      className="min-h-[42px] rounded-full border border-white/80 px-9 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-white hover:text-[#153F18] transition-colors"
                    >
                      {t.authUi.loginTitle}
                    </button>
                  </div>
                </div>

                {/* Overlay Right Half — visible during Sign In */}
                <div
                  aria-hidden={isSignUp}
                  inert={isSignUp}
                  className="auth-overlay-right relative z-10 flex h-full w-1/2 flex-col items-center justify-center px-9 text-center"
                >
                  <div className="ms-hero-content space-y-4">
                    <h2 className="text-3xl font-extrabold">{t.authUi.helloThere}</h2>
                    <p className="mx-auto max-w-[260px] text-sm leading-relaxed text-emerald-100">
                      {t.authUi.helloDesc}
                    </p>
                    <button
                      type="button"
                      tabIndex={isSignUp ? -1 : 0}
                      onClick={() => {
                        setErrorMsg(null);
                        setStatusMsg(null);
                        setView("signup");
                      }}
                      className="min-h-[42px] rounded-full border border-white/80 px-9 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-white hover:text-[#153F18] transition-colors"
                    >
                      {t.authUi.signUpBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Concise 3-Role Footer Summary */}
        <p className="mt-4 text-center text-xs text-[#4B574B]">
          {t.authUi.roleFooter}
        </p>
      </main>
    </div>
  );
}
