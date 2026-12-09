import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getDatabase, type Database } from "firebase-admin/database";

let adminApp: App | null = null;
let adminInitFailed = false;

function cleanEnv(val: string | undefined): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    cleanEnv(process.env.FIREBASE_PROJECT_ID) &&
      cleanEnv(process.env.FIREBASE_CLIENT_EMAIL) &&
      cleanEnv(process.env.FIREBASE_PRIVATE_KEY) &&
      cleanEnv(process.env.FIREBASE_DATABASE_URL).startsWith("https://")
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
    if (!adminApp) {
      const existing = getApps();
      if (existing.length > 0 && existing[0]) {
        adminApp = existing[0];
      } else {
        const privateKey = cleanEnv(process.env.FIREBASE_PRIVATE_KEY).replace(
          /\\n/g,
          "\n"
        );
        adminApp = initializeApp({
          credential: cert({
            projectId: cleanEnv(process.env.FIREBASE_PROJECT_ID),
            clientEmail: cleanEnv(process.env.FIREBASE_CLIENT_EMAIL),
            privateKey,
          }),
          databaseURL: cleanEnv(process.env.FIREBASE_DATABASE_URL),
        });
      }
    }

    return {
      configured: true,
      auth: getAuth(adminApp),
      db: getDatabase(adminApp),
    };
  } catch {
    adminInitFailed = true;
    return { configured: false, auth: null, db: null };
  }
}
