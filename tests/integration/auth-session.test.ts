import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getFirebaseAdminDiagnostics,
  normalizePrivateKey,
} from "@/lib/firebase/admin";

describe("Firebase Admin config, session error separation & mobile redirect fallback", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("parses escaped newlines and carriage returns in FIREBASE_PRIVATE_KEY", () => {
    const escaped =
      '"-----BEGIN PRIVATE KEY-----\\nABC\\r\\nXYZ\\n-----END PRIVATE KEY-----"';
    const parsed = normalizePrivateKey(escaped);
    expect(parsed).toContain("-----BEGIN PRIVATE KEY-----\nABC\nXYZ\n-----END PRIVATE KEY-----");
  });

  it("reports missing Admin credentials safely via diagnostics without exposing values", () => {
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_PRIVATE_KEY;
    const diag = getFirebaseAdminDiagnostics();
    expect(diag.hasProjectId).toBe(false);
    expect(diag.hasValidPrivateKeyPem).toBe(false);
  });

  it("detects Firebase project ID mismatch between client and server", () => {
    process.env.FIREBASE_PROJECT_ID = "mandisetu-prod";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "other-project";
    const diag = getFirebaseAdminDiagnostics();
    expect(diag.projectIdsMatch).toBe(false);
  });

  it("returns 503 configuration error (not 401 invalid token) when Admin SDK is unconfigured", async () => {
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.FIREBASE_PRIVATE_KEY;
    vi.doMock("next/headers", () => ({
      cookies: async () => ({
        set: vi.fn(),
        delete: vi.fn(),
        get: vi.fn(),
      }),
    }));

    const { POST } = await import("@/app/api/auth/session/route");
    const req = new Request("https://mandisetu-beta.vercel.app/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "firebase",
        idToken: "dummy-valid-length-id-token-0123456789",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    const json = (await res.json()) as { error?: { message?: string } };
    expect(json.error?.message).toContain("Firebase Admin SDK is not configured");
  });

  it("returns 401 for invalid ID tokens and 500 if createSessionCookie fails", async () => {
    const verifyIdTokenMock = vi.fn();
    const createSessionCookieMock = vi.fn();
    vi.doMock("next/headers", () => ({
      cookies: async () => ({
        set: vi.fn(),
        delete: vi.fn(),
        get: vi.fn(),
      }),
    }));
    vi.doMock("@/lib/firebase/admin", () => ({
      isFirebaseAdminConfigured: () => true,
      getFirebaseProjectMismatch: () => null,
      getFirebaseAdminDiagnostics: () => ({
        hasProjectId: true,
        hasClientEmail: true,
        hasPrivateKey: true,
        hasValidPrivateKeyPem: true,
        hasDatabaseUrl: true,
        projectIdsMatch: true,
        initFailed: false,
      }),
      getFirebaseAdmin: () => ({
        configured: true,
        auth: {
          verifyIdToken: verifyIdTokenMock,
          createSessionCookie: createSessionCookieMock,
        },
        db: {
          ref: () => ({
            get: async () => ({ exists: () => true, val: () => ({ role: "farmer", approvalStatus: "active" }) }),
            update: async () => undefined,
          }),
        },
      }),
    }));

    const { POST } = await import("@/app/api/auth/session/route");

    verifyIdTokenMock.mockRejectedValueOnce(new Error("Firebase ID token expired"));
    const invalidRes = await POST(
      new Request("https://mandisetu-beta.vercel.app/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "firebase",
          idToken: "expired-id-token-placeholder-0123456789",
        }),
      })
    );
    expect(invalidRes.status).toBe(401);

    verifyIdTokenMock.mockResolvedValueOnce({ uid: "u1", email: "f@test.in" });
    createSessionCookieMock.mockRejectedValueOnce(new Error("Cookie mint failure"));
    const cookieFailRes = await POST(
      new Request("https://mandisetu-beta.vercel.app/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "firebase",
          idToken: "valid-id-token-placeholder-0123456789",
        }),
      })
    );
    expect(cookieFailRes.status).toBe(500);
  });

  it("login page includes StrictMode redirect guard and popup-blocked redirect fallback", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/app/login/page.tsx"),
      "utf8"
    );
    expect(src).toContain("redirectProcessedRef");
    expect(src).toContain("authInFlightRef");
    expect(src).toContain("auth/popup-blocked");
    expect(src).toContain("signInWithRedirect");
    expect(src).toContain("getRedirectResult");
  });
});
