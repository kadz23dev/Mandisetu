"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  SUPPORTED_LOCALES,
  type ApprovalStatus,
  type BuyerApplicationDetails,
  type FpoApplicationDetails,
  type LocaleCode,
  type UserRole,
} from "@/domain/types";
import {
  getLanguageMeta,
  getTranslations,
  type LanguageMeta,
  type UIStrings,
} from "./translations";

export interface SessionActorClient {
  uid: string;
  displayName: string;
  role: UserRole;
  requestedRole: UserRole;
  approvalStatus: ApprovalStatus;
  fpoId?: string;
  buyerOrgId?: string;
  district?: string;
  preferredLocale?: string;
  primaryCommodity?: string;
  fpoApplication?: FpoApplicationDetails;
  buyerApplication?: BuyerApplicationDetails;
  isDemoSession: boolean;
  authProvider: "firebase" | "demo_sandbox";
}

interface AppContextValue {
  locale: LocaleCode;
  setLocale: (next: LocaleCode) => void;
  t: UIStrings;
  langMeta: LanguageMeta;
  actor: SessionActorClient | null;
  firebaseConfigured: boolean;
  refreshSession: () => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  voiceModalOpen: boolean;
  setVoiceModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>("mr");
  const [actor, setActor] = useState<SessionActorClient | null>(null);
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mandisetu_locale");
      if (saved && (SUPPORTED_LOCALES as readonly string[]).includes(saved)) {
        setLocaleState(saved as LocaleCode);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem("mandisetu_locale", next);
      document.documentElement.lang = next;
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          actor: SessionActorClient | null;
          firebaseConfigured: boolean;
        };
        setActor(data.actor);
        setFirebaseConfigured(Boolean(data.firebaseConfigured));
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const switchDemoRole = useCallback(async (role: UserRole) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "demo_sandbox", role }),
    });
    if (res.ok) {
      const data = (await res.json()) as { actor: SessionActorClient };
      setActor(data.actor);
    }
  }, []);

  const t = getTranslations(locale);
  const langMeta = getLanguageMeta(locale);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        t,
        langMeta,
        actor,
        firebaseConfigured,
        refreshSession,
        switchDemoRole,
        voiceModalOpen,
        setVoiceModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProvider");
  }
  return ctx;
}
