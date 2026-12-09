import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getDatabase, type Database } from "firebase-admin/database";

let adminApp: App | null = null;

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY &&
      process.env.FIREBASE_DATABASE_URL
  );
}

export function getFirebaseAdmin(): {
  configured: boolean;
  auth: Auth | null;
  db: Database | null;
} {
  if (!isFirebaseAdminConfigured()) {
    return { configured: false, auth: null, db: null };
  }

  if (!adminApp) {
    const existing = getApps();
    if (existing.length > 0 && existing[0]) {
      adminApp = existing[0];
    } else {
      const privateKey = process.env.FIREBASE_PRIVATE_KEY!.replace(
        /\\n/g,
        "\n"
      );
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID!,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
          privateKey,
        }),
        databaseURL: process.env.FIREBASE_DATABASE_URL!,
      });
    }
  }

  return {
    configured: true,
    auth: getAuth(adminApp),
    db: getDatabase(adminApp),
  };
}
