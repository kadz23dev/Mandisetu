"use client";

import React from "react";
import Link from "next/link";
import { LogIn, ShieldCheck } from "lucide-react";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export function SignInPromptCard({ featureName }: { featureName: string }) {
  const { actor, firebaseConfigured, t } = useAppContext();

  if (actor || !firebaseConfigured) {
    return null;
  }

  return (
    <section
      aria-label="Authentication required"
      className="rounded-3xl border border-[#1B5E20]/25 bg-[#F3F8F3] p-6 shadow-sm flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B5E20] text-white">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-base font-extrabold text-[#153F18]">
            {t.roles.signInFirebase}
          </h3>
          <p className="mt-1 text-sm text-[#4B574B]">
            Please sign in with your Firebase account to access {featureName} and
            protected tenant data.
          </p>
        </div>
      </div>

      <Link
        href="/login"
        className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1B5E20] px-5 text-sm font-bold text-white hover:bg-[#144718]"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        <span>Open Login Page (/login)</span>
      </Link>
    </section>
  );
}
