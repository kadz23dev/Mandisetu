"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import { getFirebaseClientConfig, isFirebaseClientConfigured } from "./config";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Database | null = null;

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
