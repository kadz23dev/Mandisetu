"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import { getFirebaseClientConfig, isFirebaseClientConfigured } from "./config";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Database | null = null;
let cachedInitError: string | null = null;
let analyticsInitialized = false;

export function getFirebaseClient(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  database: Database | null;
  initError: string | null;
  dbUrlWarning: string | null;
} {
  if (typeof window === "undefined" || !isFirebaseClientConfigured()) {
    return {
      configured: false,
      app: null,
      auth: null,
      database: null,
      initError: null,
      dbUrlWarning: null,
    };
  }

  const config = getFirebaseClientConfig();
  const dbUrlWarning =
    config.rawDatabaseUrl && !config.databaseURL
      ? `NEXT_PUBLIC_FIREBASE_DATABASE_URL ("${config.rawDatabaseUrl}") is not a root RTDB URL. Set it in Vercel to https://${config.projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`
      : null;

  if (cachedInitError) {
    return {
      configured: false,
      app: null,
      auth: null,
      database: null,
      initError: cachedInitError,
      dbUrlWarning,
    };
  }

  if (!cachedApp) {
    try {
      cachedApp =
        getApps().length > 0
          ? getApp()
          : initializeApp({
              apiKey: config.apiKey,
              authDomain: config.authDomain,
              projectId: config.projectId,
              storageBucket: config.storageBucket || undefined,
              messagingSenderId: config.messagingSenderId || undefined,
              appId: config.appId || undefined,
              measurementId: config.measurementId || undefined,
              ...(config.databaseURL ? { databaseURL: config.databaseURL } : {}),
            });
      cachedAuth = getAuth(cachedApp);
      if (config.databaseURL) {
        try {
          cachedDb = getDatabase(cachedApp, config.databaseURL);
        } catch {
          cachedDb = null;
        }
      }
    } catch (err) {
      cachedInitError =
        err instanceof Error
          ? err.message
          : "Firebase client initialization failed.";
      return {
        configured: false,
        app: null,
        auth: null,
        database: null,
        initError: cachedInitError,
        dbUrlWarning,
      };
    }
  }

  return {
    configured: Boolean(cachedApp && cachedAuth),
    app: cachedApp,
    auth: cachedAuth,
    database: cachedDb,
    initError: null,
    dbUrlWarning,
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
    // Analytics optional
  }
}
