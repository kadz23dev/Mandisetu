import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getDatabase, type Database } from "firebase-admin/database";
import { normalizeRtdbRootUrl } from "./config";

let adminApp: App | null = null;
let adminInitFailed = false;

function cleanEnv(val: string | undefined): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

export function normalizePrivateKey(raw: string | undefined): string {
  return cleanEnv(raw).replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
}

export interface FirebaseAdminDiagnostics {
  hasProjectId: boolean;
  hasClientEmail: boolean;
  hasPrivateKey: boolean;
  hasValidPrivateKeyPem: boolean;
  hasDatabaseUrl: boolean;
  projectIdsMatch: boolean;
  initFailed: boolean;
}

export function getFirebaseProjectMismatch(): string | null {
  const adminProj = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  const publicProj = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  if (adminProj && publicProj && adminProj !== publicProj) {
    return `FIREBASE_PROJECT_ID (${adminProj}) does not match NEXT_PUBLIC_FIREBASE_PROJECT_ID (${publicProj}).`;
  }
  return null;
}

export function getFirebaseAdminDiagnostics(): FirebaseAdminDiagnostics {
  const pk = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
  const adminProj = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  const publicProj = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  return {
    hasProjectId: Boolean(adminProj),
    hasClientEmail: Boolean(cleanEnv(process.env.FIREBASE_CLIENT_EMAIL)),
    hasPrivateKey: Boolean(cleanEnv(process.env.FIREBASE_PRIVATE_KEY)),
    hasValidPrivateKeyPem:
      pk.includes("BEGIN PRIVATE KEY") && pk.includes("END PRIVATE KEY"),
    hasDatabaseUrl: Boolean(normalizeRtdbRootUrl(process.env.FIREBASE_DATABASE_URL)),
    projectIdsMatch: !adminProj || !publicProj || adminProj === publicProj,
    initFailed: adminInitFailed,
  };
}

export function isFirebaseAdminConfigured(): boolean {
  const diag = getFirebaseAdminDiagnostics();
  return Boolean(
    diag.hasProjectId &&
      diag.hasClientEmail &&
      diag.hasValidPrivateKeyPem &&
      diag.hasDatabaseUrl
  );
}

export function getFirebaseAdmin(): {
  configured: boolean;
  auth: Auth | null;
  db: Database | null;
} {
  if (!isFirebaseAdminConfigured() || adminInitFailed) {
    return { configured: false, auth: null, db: null };
  }

  try {
    const mismatch = getFirebaseProjectMismatch();
    if (mismatch) {
      console.error("[firebase-admin]", { stage: "project_check", message: mismatch });
    }
    const dbUrl = normalizeRtdbRootUrl(process.env.FIREBASE_DATABASE_URL);
    if (!adminApp) {
      const existing = getApps();
      if (existing.length > 0 && existing[0]) {
        adminApp = existing[0];
      } else {
        const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
        adminApp = initializeApp({
          credential: cert({
            projectId: cleanEnv(process.env.FIREBASE_PROJECT_ID),
            clientEmail: cleanEnv(process.env.FIREBASE_CLIENT_EMAIL),
            privateKey,
          }),
          databaseURL: dbUrl,
        });
      }
    }

    return {
      configured: true,
      auth: getAuth(adminApp),
      db: getDatabase(adminApp),
    };
  } catch (err) {
    adminInitFailed = true;
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "init_error";
    console.error("[firebase-admin]", {
      stage: "initializeApp",
      code,
      message: err instanceof Error ? err.message : "Initialization failed",
    });
    return { configured: false, auth: null, db: null };
  }
}
