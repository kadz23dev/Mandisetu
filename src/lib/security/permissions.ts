import "server-only";
import type { NextResponse } from "next/server";
import type { UserRole } from "@/domain/types";
import { apiError } from "@/lib/security/api-response";
import { type AuthenticatedActor, resolveActor } from "@/lib/security/auth-guard";

export type AuthCheckResult =
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse };

/** Ensures the request carries a verified authenticated actor (401 otherwise). */
export async function requireAuthenticated(
  request: Request
): Promise<AuthCheckResult> {
  const actor = await resolveActor(request);
  if (!actor) {
    return {
      ok: false,
      response: apiError(401, "UNAUTHENTICATED", "Authentication is required."),
    };
  }
  return { ok: true, actor };
}

/** Verifies actor holds one of the allowed active roles (403 otherwise). */
export function requireActiveRole(
  actor: AuthenticatedActor,
  allowedRoles: UserRole[]
): NextResponse | null {
  if (actor.approvalStatus !== "active") {
    return apiError(
      403,
      "APPROVAL_REQUIRED",
      `Account status "${actor.approvalStatus}" requires administrator approval before this action.`
    );
  }
  if (!allowedRoles.includes(actor.role)) {
    return apiError(
      403,
      "FORBIDDEN",
      `Role "${actor.role}" is not permitted to perform this action.`
    );
  }
  return null;
}

/** Ensures actor is an active Farmer (or Admin). */
export function requireActiveFarmer(actor: AuthenticatedActor): NextResponse | null {
  return requireActiveRole(actor, ["farmer", "admin"]);
}

/**
 * Ensures actor is an approved FPO Manager with an assigned FPO organization
 * matching optional targetFpoId (or Admin).
 */
export function requireApprovedFpoManager(
  actor: AuthenticatedActor,
  targetFpoId?: string
): NextResponse | null {
  if (actor.role === "admin" && actor.approvalStatus === "active") {
    return null;
  }
  if (actor.role !== "fpo_manager") {
    return apiError(
      403,
      "FORBIDDEN",
      "Only an approved FPO Manager can access or manage this FPO workspace."
    );
  }
  if (actor.approvalStatus !== "active" || !actor.fpoId) {
    return apiError(
      403,
      "FPO_APPROVAL_REQUIRED",
      "Your FPO Manager application is pending administrator approval and organization assignment."
    );
  }
  if (targetFpoId && actor.fpoId !== targetFpoId) {
    return apiError(
      403,
      "FORBIDDEN",
      "You cannot access or modify another FPO organization."
    );
  }
  return null;
}

/**
 * Ensures actor is an approved Buyer with an assigned buyer organization
 * matching optional targetBuyerOrgId (or Admin).
 */
export function requireApprovedBuyer(
  actor: AuthenticatedActor,
  targetBuyerOrgId?: string
): NextResponse | null {
  if (actor.role === "admin" && actor.approvalStatus === "active") {
    return null;
  }
  if (actor.role !== "buyer") {
    return apiError(
      403,
      "FORBIDDEN",
      "Only a reviewed Buyer account can perform buyer actions."
    );
  }
  if (actor.approvalStatus !== "active" || !actor.buyerOrgId) {
    return apiError(
      403,
      "BUYER_REVIEW_REQUIRED",
      "Your Buyer account is pending platform review before you can publish requirements or submit binding offers."
    );
  }
  if (targetBuyerOrgId && actor.buyerOrgId !== targetBuyerOrgId) {
    return apiError(
      403,
      "FORBIDDEN",
      "You cannot access or modify another buyer organization's private records."
    );
  }
  return null;
}

/** Ensures actor is an active Admin (never granted via public signup). */
export function requireAdmin(actor: AuthenticatedActor): NextResponse | null {
  return requireActiveRole(actor, ["admin"]);
}

/** Checks whether actor owns a resource (or is Admin). */
export function isResourceOwnerOrAdmin(
  actor: AuthenticatedActor,
  ownerUserId: string
): boolean {
  return actor.role === "admin" || actor.uid === ownerUserId;
}

/** Returns true when account awaits admin/reviewer approval. */
export function isPendingApproval(actor: AuthenticatedActor): boolean {
  return (
    actor.approvalStatus === "pending_fpo_approval" ||
    actor.approvalStatus === "pending_buyer_review"
  );
}
