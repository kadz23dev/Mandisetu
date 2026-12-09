function cleanEnv(val: string | undefined): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

/**
 * Validates that a Firebase Realtime Database URL points to the root of a
 * *.firebaseio.com or *.firebasedatabase.app database.
 * If a Firebase Console web URL (console.firebase.google.com/.../database/<db>/...)
 * was pasted by mistake, returns empty string cleanly without crashing.
 */
export function normalizeRtdbRootUrl(raw: string | undefined): string {
  const cleaned = cleanEnv(raw).replace(/\/+$/, "");
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    const isRtdbHost =
      parsed.hostname.endsWith(".firebaseio.com") ||
      parsed.hostname.endsWith(".firebasedatabase.app");
    if (
      parsed.protocol === "https:" &&
      isRtdbHost &&
      (parsed.pathname === "" || parsed.pathname === "/")
    ) {
      return parsed.origin;
    }
    return "";
  } catch {
    return "";
  }
}

export function isFirebaseClientConfigured(): boolean {
  const cfg = getFirebaseClientConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId);
}

export function getFirebaseClientConfig() {
  const rawDatabaseUrl = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL);
  return {
    apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    databaseURL: normalizeRtdbRootUrl(rawDatabaseUrl),
    projectId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
    appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
    measurementId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
  };
}
