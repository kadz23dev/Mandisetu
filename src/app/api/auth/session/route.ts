import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { UserRole } from "@/domain/types";
import { getFirebaseAdmin, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { apiError, zodValidationError } from "@/lib/security/api-response";
import {
  type AuthenticatedActor,
  DEMO_COOKIE_NAME,
  getDemoActorForRole,
  resolveActor,
  SESSION_COOKIE_NAME,
  signDemoSessionPayload,
} from "@/lib/security/auth-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifySameOriginIfPresent } from "@/lib/security/route-helpers";

const SessionPostSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("firebase"),
    idToken: z.string().min(20),
    role: z.enum(["farmer", "fpo_manager", "buyer"]).optional(),
    displayName: z.string().min(2).max(80).optional(),
    district: z.string().min(2).max(80).optional(),
    preferredLocale: z.string().min(2).max(10).optional(),
  }),
  z.object({
    mode: z.literal("demo_sandbox"),
    role: z.enum(["farmer", "fpo_manager", "buyer", "admin"]),
  }),
]);

export async function GET(request: Request) {
  const actor = await resolveActor(request, { allowDefaultDemoRead: true });
  return NextResponse.json({
    actor,
    firebaseConfigured: isFirebaseAdminConfigured(),
  });
}

export async function POST(request: Request) {
  if (!verifySameOriginIfPresent(request)) {
    return apiError(403, "FORBIDDEN", "Cross-origin session mutation rejected.");
  }

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`auth:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many session requests.", [], {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "VALIDATION_ERROR", "Malformed JSON body.");
  }

  const parsed = SessionPostSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  if (parsed.data.mode === "firebase") {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.auth || !admin.db) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Firebase Admin SDK is not configured on this server."
      );
    }

    try {
      const decoded = await admin.auth.verifyIdToken(parsed.data.idToken, true);
      const userRef = admin.db.ref(`users/${decoded.uid}`);
      const existingSnap = await userRef.get();

      let finalRole: UserRole;
      let finalName: string;
      let finalFpoId: string | undefined;
      let finalBuyerOrgId: string | undefined;

      if (!existingSnap.exists()) {
        // Initial non-admin role registration bound securely on first session creation
        const requestedRole = parsed.data.role ?? "farmer";
        finalRole = requestedRole;
        finalName =
          parsed.data.displayName || decoded.name || decoded.email || "Farmer";
        const fpoId =
          requestedRole === "fpo_manager" || requestedRole === "farmer"
            ? "fpo-sahyadri"
            : null;
        const buyerOrgId =
          requestedRole === "buyer" ? "buyer-freshchain" : null;
        finalFpoId = fpoId ?? undefined;
        finalBuyerOrgId = buyerOrgId ?? undefined;

        await userRef.set({
          uid: decoded.uid,
          displayName: finalName,
          role: requestedRole,
          fpoId,
          buyerOrgId,
          district: parsed.data.district ?? "Pune",
          preferredLocale: parsed.data.preferredLocale ?? "mr",
          createdAt: new Date().toISOString(),
        });
        if (fpoId) {
          await admin.db.ref(`fpo_members/${fpoId}/${decoded.uid}`).set(true);
        }
        if (buyerOrgId) {
          await admin.db
            .ref(`buyer_members/${buyerOrgId}/${decoded.uid}`)
            .set(true);
        }
      } else {
        const profile = existingSnap.val() as {
          role?: UserRole;
          displayName?: string;
          fpoId?: string;
          buyerOrgId?: string;
        } | null;
        finalRole = profile?.role ?? "farmer";
        finalName =
          profile?.displayName ||
          decoded.name ||
          decoded.email ||
          "MandiSetu User";
        finalFpoId = profile?.fpoId;
        finalBuyerOrgId = profile?.buyerOrgId;

        if (parsed.data.preferredLocale) {
          await userRef.update({
            preferredLocale: parsed.data.preferredLocale,
            updatedAt: new Date().toISOString(),
          });
        }
      }

      const expiresIn = 5 * 24 * 60 * 60 * 1000;
      const sessionCookie = await admin.auth.createSessionCookie(
        parsed.data.idToken,
        { expiresIn }
      );
      cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: expiresIn / 1000,
      });

      const actor: AuthenticatedActor = {
        uid: decoded.uid,
        displayName: finalName,
        role: finalRole,
        fpoId: finalFpoId,
        buyerOrgId: finalBuyerOrgId,
        isDemoSession: false,
        authProvider: "firebase",
      };
      return NextResponse.json({ actor });
    } catch {
      return apiError(401, "UNAUTHENTICATED", "Invalid or expired Firebase ID token.");
    }
  }

  // Demo sandbox switch — explicitly blocked if Firebase Admin is configured
  if (isFirebaseAdminConfigured() || process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
    return apiError(
      403,
      "FORBIDDEN",
      "Demo sandbox session switching is disabled in live Firebase mode."
    );
  }

  const token = signDemoSessionPayload(parsed.data.role);
  cookieStore.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });

  return NextResponse.json({
    actor: getDemoActorForRole(parsed.data.role),
    isDemoSandbox: true,
  });
}

export async function DELETE(request: Request) {
  if (!verifySameOriginIfPresent(request)) {
    return apiError(403, "FORBIDDEN", "Cross-origin sign-out rejected.");
  }
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(DEMO_COOKIE_NAME);
  return NextResponse.json({ signedOut: true });
}
