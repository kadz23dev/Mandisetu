"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import { getFirebaseClientConfig, isFirebaseClientConfigured } from "./config";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Database | null = null;
let analyticsInitialized = false;

export function getFirebaseClient(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  database: Database | null;
} {
  if (!isFirebaseClientConfigured()) {
    return { configured: false, app: null, auth: null, database: null };
  }
  if (!cachedApp) {
    const config = getFirebaseClientConfig();
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
    cachedAuth = getAuth(cachedApp);
    cachedDb = getDatabase(cachedApp);
  }
  return {
    configured: true,
    app: cachedApp,
    auth: cachedAuth,
    database: cachedDb,
  };
}

export async function initFirebaseAnalyticsIfSupported(): Promise<void> {
  if (typeof window === "undefined" || analyticsInitialized) return;
  const fb = getFirebaseClient();
  const cfg = getFirebaseClientConfig();
  if (!fb.configured || !fb.app || !cfg.measurementId) return;
  try {
    const analyticsMod = await import("firebase/analytics");
    if (await analyticsMod.isSupported()) {
      analyticsMod.getAnalytics(fb.app);
      analyticsInitialized = true;
    }
  } catch {
    // Analytics optional; ignore if blocked by browser privacy settings
  }
}
