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
import { ref, set } from "firebase/database";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Globe,
  KeyRound,
  LogIn,
  ShieldCheck,
  Store,
  UserPlus,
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

type SelectableRole = Exclude<UserRole, "admin">;

const ROLE_CARDS: Array<{
  role: SelectableRole;
  title: string;
  subtitle: string;
  goal: string;
  highlights: string[];
  landingRoute: string;
  icon: typeof Wheat;
}> = [
  {
    role: "farmer",
    title: "1. Farmer — Produce Seller",
    subtitle: "Individual farmer selling crops",
    goal: "Get the highest realistic net payout after costs.",
    highlights: [
      "Compare mandi prices minus transport & handling",
      "Join FPO collective lots & track payouts",
      "Ask Gemini AI advisor in 11 languages",
    ],
    landingRoute: "/",
    icon: Wheat,
  },
  {
    role: "fpo_manager",
    title: "2. FPO Manager — Coordinator",
    subtitle: "Farmer Producer Organization lead",
    goal: "Combine compatible produce & negotiate bulk sales.",
    highlights: [
      "Review farmer pledges & verify grade compatibility",
      "Track pooled quantity vs target shortfall",
      "Accept buyer offers, weighment & farmer payouts",
    ],
    landingRoute: "/fpo",
    icon: Users,
  },
  {
    role: "buyer",
    title: "3. Buyer — Produce Purchaser",
    subtitle: "Wholesaler, retailer or processor",
    goal: "Source graded produce at transparent terms.",
    highlights: [
      "Submit profile for platform review",
      "Post commodity requirements & bid on FPO lots",
      "Track accepted orders & delivery progress",
    ],
    landingRoute: "/buyers",
    icon: Store,
  },
];

function getRoleLandingRoute(role: SelectableRole): string {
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

  const [selectedRole, setSelectedRole] = useState<SelectableRole>("farmer");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [district, setDistrict] = useState("Pune");

  const [clientReady, setClientReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fb = getFirebaseClient();
    setClientReady(fb.configured);
    if (fb.initError) {
      setErrorMsg(fb.initError);
      return;
    }
    if (!fb.configured || !fb.auth) return;
    void initFirebaseAnalyticsIfSupported();
    const unsub = onAuthStateChanged(fb.auth, (user) => {
      setFbUser(user);
    });
    return () => unsub();
  }, []);

  const finishLoginAndRedirect = async (
    user: User,
    chosenName: string,
    chosenRole: SelectableRole
  ) => {
    const fb = getFirebaseClient();
    if (fb.database) {
      try {
        await set(ref(fb.database, `users/${user.uid}`), {
          uid: user.uid,
          displayName: chosenName || user.displayName || user.email || "Member",
          role: chosenRole,
          district,
          preferredLocale: locale,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // Ignore if RTDB rules restrict direct write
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
          err.error?.message ?? "Failed to verify session with server."
        );
      }
      await refreshSession();
    } else {
      await switchDemoRole(chosenRole);
    }

    router.push(getRoleLandingRoute(chosenRole));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const fb = getFirebaseClient();
    if (!fb.configured || !fb.auth) {
      await switchDemoRole(selectedRole);
      router.push(getRoleLandingRoute(selectedRole));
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
        const finalName = displayName.trim() || "MandiSetu Member";
        await updateProfile(cred.user, { displayName: finalName });
        await finishLoginAndRedirect(cred.user, finalName, selectedRole);
      } else {
        const cred = await signInWithEmailAndPassword(
          fb.auth,
          email.trim(),
          password
        );
        await finishLoginAndRedirect(
          cred.user,
          cred.user.displayName || displayName,
          selectedRole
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

  const activeCard =
    ROLE_CARDS.find((r) => r.role === selectedRole) ?? ROLE_CARDS[0]!;

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#182218]">
      {/* Clean Standalone Top Bar */}
      <header className="border-b border-[#E4DFD0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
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
          </Link>

          <div className="flex items-center gap-2.5">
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
                className="min-h-[44px] rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] pl-9 pr-3 text-sm font-semibold"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#D8D3C4] bg-white px-3.5 text-xs font-bold text-[#153F18] hover:bg-[#EBF3EB]"
            >
              <span>Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6"
      >
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#153F18]">
            Choose Your MandiSetu Role &amp; Sign In
          </h1>
          <p className="mt-2 text-sm text-[#4B574B]">
            Each role lands on a tailored workspace: Farmers compare net payout,
            FPO Managers assemble bulk lots, and Buyers bid with transparent
            terms.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: 3 Separate Role Cards */}
          <section
            aria-label="Select your role"
            className="space-y-3 lg:col-span-6"
          >
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = selectedRole === card.role;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => setSelectedRole(card.role)}
                  aria-pressed={isSelected}
                  className={`w-full text-left rounded-3xl border p-5 transition-all ${
                    isSelected
                      ? "border-[#1B5E20] bg-white ring-2 ring-[#1B5E20]/20 shadow-md"
                      : "border-[#E4DFD0] bg-white/80 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                          isSelected
                            ? "bg-[#1B5E20] text-white"
                            : "bg-[#EBF3EB] text-[#1B5E20]"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="text-base font-extrabold text-[#153F18]">
                          {card.title}
                        </h2>
                        <p className="text-xs text-[#4B574B]">{card.subtitle}</p>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5E20]">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#182218]">
                    Goal: {card.goal}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[#4B574B]">
                    {card.highlights.map((h) => (
                      <li key={h}>• {h}</li>
                    ))}
                  </ul>
                </button>
              );
            })}

            {/* Collaboration Flow Strip */}
            <div className="rounded-2xl border border-[#DCE5DC] bg-[#F3F8F3] p-4 text-xs text-[#153F18]">
              <p className="font-bold">How All Three Roles Work Together</p>
              <p className="mt-1 text-[#4B574B]">
                1 · Farmer pledges 20 qtl onions → 2 · FPO Manager builds 100 qtl
                bulk lot → 3 · Buyer bids &amp; FPO records weighment + farmer-wise
                payout.
              </p>
            </div>
          </section>

          {/* Right: Login / Registration Form */}
          <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#EBF3EB] px-4 py-3 text-xs font-bold text-[#153F18]">
              <span>Entering as: {activeCard.title}</span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                {clientReady ? "Firebase Auth Active" : "Preview Mode"}
              </span>
            </div>

            {statusMsg && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-950"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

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

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div>
                    <label
                      htmlFor="login-name"
                      className="block text-sm font-semibold"
                    >
                      Full Name / Organization Name
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        id="login-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={
                          selectedRole === "buyer"
                            ? "e.g. FreshChain Agri Traders"
                            : selectedRole === "fpo_manager"
                              ? "e.g. Sahyadri FPO"
                              : "e.g. Ramesh Patil"
                        }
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
                      District / Market Belt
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
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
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
                    ? `Create ${t.roles[selectedRole]} Account`
                    : `Sign In & Open ${t.roles[selectedRole]} Dashboard`}
              </button>
            </form>

            {clientReady && (
              <div className="space-y-2.5 border-t border-[#ECE7DA] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGoogleSignIn()}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-sm font-bold text-[#182218] hover:bg-[#FAF8F3] disabled:opacity-50"
                >
                  <span>Continue with Google</span>
                </button>

                {mode === "signin" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handlePasswordReset()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
                  >
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Forgot password? Send reset email</span>
                  </button>
                )}

                {fbUser && (
                  <p className="text-xs text-[#4B574B]">
                    Currently signed in as <strong>{fbUser.email}</strong>.{" "}
                    <Link
                      href="/account"
                      className="font-bold text-[#1B5E20] underline"
                    >
                      Manage Account →
                    </Link>
                  </p>
                )}
              </div>
            )}

            {/* Clean Quick Preview Access (when live server session isn't active) */}
            {!firebaseConfigured && (
              <div className="rounded-2xl border border-[#E4DFD0] bg-[#FAF8F3] p-4 space-y-2.5">
                <p className="text-xs font-bold text-[#153F18]">
                  Instant Role Preview (Synthetic Demo Workspace)
                </p>
                <p className="text-xs text-[#4B574B]">
                  Explore each role&apos;s dedicated dashboard directly without
                  creating an account:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(["farmer", "fpo_manager", "buyer"] as SelectableRole[]).map(
                    (r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleQuickPreviewEnter(r)}
                        className="min-h-[44px] rounded-xl border border-[#1B5E20]/30 bg-white px-3 text-xs font-bold text-[#153F18] hover:bg-[#EBF3EB]"
                      >
                        Enter as {t.roles[r]} →
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
