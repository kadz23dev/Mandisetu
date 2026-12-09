import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import type {
  ApprovalStatus,
  BuyerApplicationDetails,
  FpoApplicationDetails,
  UserRole,
} from "@/domain/types";
import {
  getFirebaseAdmin,
  getFirebaseAdminDiagnostics,
  getFirebaseProjectMismatch,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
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
import { sanitizeUserText } from "@/lib/security/sanitize";

const FpoApplicationSchema = z.object({
  orgName: z.string().min(2).max(120),
  district: z.string().min(2).max(80),
  registrationNumber: z.string().max(80).optional(),
});

const BuyerApplicationSchema = z.object({
  businessName: z.string().min(2).max(120),
  district: z.string().min(2).max(80),
  licenseNumber: z.string().max(80).optional(),
  businessType: z.string().max(60).optional(),
});

const SessionPostSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("firebase"),
    idToken: z.string().min(20),
    role: z.enum(["farmer", "fpo_manager", "buyer"]).optional(),
    displayName: z.string().min(2).max(80).optional(),
    district: z.string().min(2).max(80).optional(),
    preferredLocale: z.string().min(2).max(10).optional(),
    fpoApplication: FpoApplicationSchema.optional(),
    buyerApplication: BuyerApplicationSchema.optional(),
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

function extractFirebaseErrorInfo(err: unknown): {
  code: string;
  message: string;
} {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "unknown_error";
  const message =
    err instanceof Error ? err.message : "Unexpected Firebase error";
  return { code, message };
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
      const diag = getFirebaseAdminDiagnostics();
      console.error("[auth/session]", { stage: "admin_init", diagnostics: diag });
      return apiError(
        503,
        "INTERNAL_ERROR",
        "Firebase Admin SDK is not configured on this server. Check FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_DATABASE_URL."
      );
    }

    const projectMismatch = getFirebaseProjectMismatch();
    if (projectMismatch) {
      console.error("[auth/session]", {
        stage: "project_mismatch",
        diagnostics: getFirebaseAdminDiagnostics(),
      });
      return apiError(
        500,
        "INTERNAL_ERROR",
        "Firebase project mismatch between client and server configuration."
      );
    }

    // Stage 1: Verify Firebase ID token
    let decoded;
    try {
      decoded = await admin.auth.verifyIdToken(parsed.data.idToken, true);
    } catch (err) {
      const info = extractFirebaseErrorInfo(err);
      console.error("[auth/session]", { stage: "verify_id_token", code: info.code, message: info.message });
      const msgLower = info.message.toLowerCase();
      const isProjectMismatch =
        Boolean(getFirebaseProjectMismatch()) ||
        msgLower.includes("incorrect \"aud\"") ||
        msgLower.includes("project id");
      return apiError(
        401,
        "UNAUTHENTICATED",
        isProjectMismatch
          ? "Firebase project mismatch between client and server configuration."
          : "Invalid, expired, or revoked Firebase ID token. Please sign in again."
      );
    }

    // Stage 2: Load or idempotently create user profile in RTDB
    let finalRole: UserRole;
    let finalRequestedRole: UserRole;
    let finalApprovalStatus: ApprovalStatus;
    let finalName: string;
    let finalFpoId: string | undefined;
    let finalBuyerOrgId: string | undefined;
    let finalFpoApp: FpoApplicationDetails | undefined;
    let finalBuyerApp: BuyerApplicationDetails | undefined;

    try {
      const userRef = admin.db.ref(`users/${decoded.uid}`);
      const existingSnap = await userRef.get();

      if (!existingSnap.exists()) {
        // Initial non-admin registration: never grant shared FPO or Buyer orgs automatically.
        const requestedRole = parsed.data.role ?? "farmer";
        finalRole = requestedRole;
        finalRequestedRole = requestedRole;
        finalName = sanitizeUserText(
          parsed.data.displayName || decoded.name || decoded.email || "Farmer",
          80
        );
        finalApprovalStatus =
          requestedRole === "fpo_manager"
            ? "pending_fpo_approval"
            : requestedRole === "buyer"
              ? "pending_buyer_review"
              : "active";

        if (requestedRole === "fpo_manager") {
          const cleanRegNo = parsed.data.fpoApplication?.registrationNumber
            ? sanitizeUserText(parsed.data.fpoApplication.registrationNumber, 80)
            : "";
          finalFpoApp = {
            orgName: sanitizeUserText(
              parsed.data.fpoApplication?.orgName || `${finalName} FPO`,
              120
            ),
            district: sanitizeUserText(
              parsed.data.fpoApplication?.district || parsed.data.district || "Pune",
              80
            ),
            ...(cleanRegNo ? { registrationNumber: cleanRegNo } : {}),
          };
        }
        if (requestedRole === "buyer") {
          const cleanLicNo = parsed.data.buyerApplication?.licenseNumber
            ? sanitizeUserText(parsed.data.buyerApplication.licenseNumber, 80)
            : "";
          const cleanBizType = parsed.data.buyerApplication?.businessType
            ? sanitizeUserText(parsed.data.buyerApplication.businessType, 60)
            : "";
          finalBuyerApp = {
            businessName: sanitizeUserText(
              parsed.data.buyerApplication?.businessName || `${finalName} Traders`,
              120
            ),
            district: sanitizeUserText(
              parsed.data.buyerApplication?.district || parsed.data.district || "Pune",
              80
            ),
            ...(cleanLicNo ? { licenseNumber: cleanLicNo } : {}),
            ...(cleanBizType ? { businessType: cleanBizType } : {}),
          };
        }

        await userRef.set({
          uid: decoded.uid,
          displayName: finalName,
          role: finalRole,
          requestedRole: finalRequestedRole,
          approvalStatus: finalApprovalStatus,
          fpoId: null,
          buyerOrgId: null,
          district: sanitizeUserText(parsed.data.district ?? "Pune", 80),
          preferredLocale: parsed.data.preferredLocale ?? "mr",
          ...(finalFpoApp ? { fpoApplication: finalFpoApp } : {}),
          ...(finalBuyerApp ? { buyerApplication: finalBuyerApp } : {}),
          createdAt: new Date().toISOString(),
        });
      } else {
        // Existing account: preserve server-authoritative role, approvalStatus, and org membership
        const profile = existingSnap.val() as {
          role?: UserRole;
          requestedRole?: UserRole;
          approvalStatus?: ApprovalStatus;
          displayName?: string;
          fpoId?: string;
          buyerOrgId?: string;
          fpoApplication?: FpoApplicationDetails;
          buyerApplication?: BuyerApplicationDetails;
        } | null;
        finalRole = profile?.role ?? "farmer";
        finalRequestedRole = profile?.requestedRole ?? finalRole;
        finalApprovalStatus = profile?.approvalStatus ?? "active";
        finalName =
          profile?.displayName ||
          decoded.name ||
          decoded.email ||
          "MandiSetu User";
        finalFpoId = profile?.fpoId || undefined;
        finalBuyerOrgId =
          profile?.buyerOrgId ||
          (finalRole === "buyer" && finalApprovalStatus === "active"
            ? `buyer-${decoded.uid.slice(0, 12)}`
            : undefined);
        finalFpoApp = profile?.fpoApplication;
        finalBuyerApp = profile?.buyerApplication;

        if (parsed.data.preferredLocale) {
          await userRef.update({
            preferredLocale: parsed.data.preferredLocale,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      const info = extractFirebaseErrorInfo(err);
      console.error("[auth/session]", { stage: "rtdb_profile", code: info.code, message: info.message });
      return apiError(
        500,
        "INTERNAL_ERROR",
        "Unable to load or save your user profile in Firebase Realtime Database."
      );
    }

    // Stage 3: Mint HttpOnly Firebase session cookie
    const expiresIn = 5 * 24 * 60 * 60 * 1000;
    let sessionCookie: string;
    try {
      sessionCookie = await admin.auth.createSessionCookie(
        parsed.data.idToken,
        { expiresIn }
      );
    } catch (err) {
      const info = extractFirebaseErrorInfo(err);
      console.error("[auth/session]", { stage: "create_session_cookie", code: info.code, message: info.message });
      return apiError(
        500,
        "INTERNAL_ERROR",
        "Firebase authentication succeeded, but establishing the server session cookie failed."
      );
    }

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
      requestedRole: finalRequestedRole,
      approvalStatus: finalApprovalStatus,
      fpoId: finalFpoId,
      buyerOrgId: finalBuyerOrgId,
      fpoApplication: finalFpoApp,
      buyerApplication: finalBuyerApp,
      isDemoSession: false,
      authProvider: "firebase",
    };
    return NextResponse.json({ actor });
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
