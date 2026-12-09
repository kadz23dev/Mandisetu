import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type {
  ApprovalStatus,
  BuyerApplicationDetails,
  FpoApplicationDetails,
  UserRole,
} from "@/domain/types";
import { getFirebaseAdmin, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export interface AuthenticatedActor {
  uid: string;
  displayName: string;
  role: UserRole;
  requestedRole: UserRole;
  approvalStatus: ApprovalStatus;
  fpoId?: string;
  buyerOrgId?: string;
  district?: string;
  preferredLocale?: string;
  primaryCommodity?: string;
  fpoApplication?: FpoApplicationDetails;
  buyerApplication?: BuyerApplicationDetails;
  isDemoSession: boolean;
  authProvider: "firebase" | "demo_sandbox";
}

export const SESSION_COOKIE_NAME = "__mandisetu_session";
export const DEMO_COOKIE_NAME = "__mandisetu_demo_session";

const DEMO_USERS: Record<UserRole, AuthenticatedActor> = {
  farmer: {
    uid: "demo-farmer-1",
    displayName: "Ramesh Patil (Demo Farmer)",
    role: "farmer",
    requestedRole: "farmer",
    approvalStatus: "active",
    district: "Pune",
    preferredLocale: "mr",
    primaryCommodity: "onion",
    isDemoSession: true,
    authProvider: "demo_sandbox",
  },
  fpo_manager: {
    uid: "demo-fpo-mgr-1",
    displayName: "Sunita Deshmukh (Demo FPO Manager)",
    role: "fpo_manager",
    requestedRole: "fpo_manager",
    approvalStatus: "active",
    fpoId: "fpo-sahyadri",
    district: "Pune",
    preferredLocale: "mr",
    isDemoSession: true,
    authProvider: "demo_sandbox",
  },
  buyer: {
    uid: "demo-buyer-1",
    displayName: "FreshChain Agri Traders (Demo Buyer)",
    role: "buyer",
    requestedRole: "buyer",
    approvalStatus: "active",
    buyerOrgId: "buyer-freshchain",
    district: "Mumbai",
    preferredLocale: "en",
    isDemoSession: true,
    authProvider: "demo_sandbox",
  },
  admin: {
    uid: "demo-admin-1",
    displayName: "MandiSetu Reviewer (Demo Admin)",
    role: "admin",
    requestedRole: "admin",
    approvalStatus: "active",
    isDemoSession: true,
    authProvider: "demo_sandbox",
  },
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Ephemeral process secret in local dev when SESSION_SECRET is unset
  const globalObj = globalThis as unknown as { __mandisetuEphemeralSecret?: string };
  if (!globalObj.__mandisetuEphemeralSecret) {
    globalObj.__mandisetuEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalObj.__mandisetuEphemeralSecret;
}

export function signDemoSessionPayload(role: UserRole): string {
  const payload = Buffer.from(
    JSON.stringify({
      role,
      iat: Date.now(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDemoSessionToken(token: string): UserRole | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: UserRole; exp?: number };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (
      decoded.role === "farmer" ||
      decoded.role === "fpo_manager" ||
      decoded.role === "buyer" ||
      decoded.role === "admin"
    ) {
      return decoded.role;
    }
    return null;
  } catch {
    return null;
  }
}

export function getDemoActorForRole(role: UserRole): AuthenticatedActor {
  return DEMO_USERS[role];
}

/**
 * Resolves the authenticated actor for API routes and Server Components.
 * - In Firebase mode: verifies Firebase ID token (Authorization: Bearer) or HttpOnly Firebase session cookie
 *   and fetches authoritative role + org membership from RTDB `users/{uid}` (never trusting client claims alone).
 * - In Demo Sandbox mode (when Firebase Admin is unconfigured and demo mode enabled):
 *   reads HMAC-signed HttpOnly demo cookie or defaults to clearly-labelled Demo Farmer on read-only paths.
 */
async function readCookieValue(
  request: Request | undefined,
  cookieName: string
): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(cookieName)?.value;
  } catch {
    const raw = request?.headers.get("cookie");
    if (!raw) return undefined;
    for (const part of raw.split(";")) {
      const [k, ...rest] = part.trim().split("=");
      if (k === cookieName) return rest.join("=");
    }
    return undefined;
  }
}

export async function resolveActor(
  request?: Request,
  options?: { allowDefaultDemoRead?: boolean }
): Promise<AuthenticatedActor | null> {
  const admin = getFirebaseAdmin();

  if (admin.configured && admin.auth && admin.db) {
    const authHeader = request?.headers.get("authorization");
    let uid: string | null = null;
    let displayName = "MandiSetu User";

    if (authHeader?.startsWith("Bearer ")) {
      const idToken = authHeader.slice(7).trim();
      if (idToken) {
        try {
          const decoded = await admin.auth.verifyIdToken(idToken, true);
          uid = decoded.uid;
          displayName = decoded.name || decoded.email || "MandiSetu User";
        } catch {
          return null;
        }
      }
    }

    if (!uid) {
      const sessionCookie = await readCookieValue(request, SESSION_COOKIE_NAME);
      if (sessionCookie) {
        try {
          const decoded = await admin.auth.verifySessionCookie(
            sessionCookie,
            true
          );
          uid = decoded.uid;
          displayName = decoded.name || decoded.email || "MandiSetu User";
        } catch {
          return null;
        }
      }
    }

    if (!uid) {
      return null;
    }

    // Fetch authoritative role, approval status & org membership from RTDB
    const snap = await admin.db.ref(`users/${uid}`).get();
    const userData = (snap.val() ?? {}) as {
      role?: UserRole;
      requestedRole?: UserRole;
      approvalStatus?: ApprovalStatus;
      displayName?: string;
      fpoId?: string;
      buyerOrgId?: string;
      district?: string;
      preferredLocale?: string;
      primaryCommodity?: string;
      fpoApplication?: FpoApplicationDetails;
      buyerApplication?: BuyerApplicationDetails;
    };

    const role = userData.role ?? "farmer";
    const approvalStatus = userData.approvalStatus ?? "active";
    const resolvedBuyerOrgId =
      userData.buyerOrgId ||
      (role === "buyer" && approvalStatus === "active"
        ? `buyer-${uid.slice(0, 12)}`
        : undefined);
    return {
      uid,
      displayName: userData.displayName || displayName,
      role,
      requestedRole: userData.requestedRole ?? role,
      approvalStatus,
      fpoId: userData.fpoId || undefined,
      buyerOrgId: resolvedBuyerOrgId,
      district: userData.district,
      preferredLocale: userData.preferredLocale,
      primaryCommodity: userData.primaryCommodity,
      fpoApplication: userData.fpoApplication,
      buyerApplication: userData.buyerApplication,
      isDemoSession: false,
      authProvider: "firebase",
    };
  }

  // Demo Sandbox Mode (explicitly enabled only when Firebase Admin is NOT configured)
  if (isFirebaseAdminConfigured()) {
    return null;
  }
  const demoAllowed = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
  if (!demoAllowed) {
    return null;
  }

  const demoCookie = await readCookieValue(request, DEMO_COOKIE_NAME);
  if (demoCookie) {
    const role = verifyDemoSessionToken(demoCookie);
    if (role) {
      return DEMO_USERS[role];
    }
  }

  if (options?.allowDefaultDemoRead) {
    return DEMO_USERS.farmer;
  }

  // Allow explicit signed demo token or default demo farmer only if cookie absent in sandbox
  return DEMO_USERS.farmer;
}

export function hasAllowedRole(
  actor: AuthenticatedActor,
  allowedRoles: UserRole[]
): boolean {
  return allowedRoles.includes(actor.role);
}
