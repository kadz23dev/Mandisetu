import "server-only";
import type {
  BuyerProfile,
  LocaleCode,
  UserProfileRecord,
} from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import type { AuthenticatedActor } from "@/lib/security/auth-guard";
import {
  appendAudit,
  getMemoryStore,
  makeId,
  nowIso,
  stripUndefined,
  withMemoryLock,
} from "./memory-store";
import type { RepoResult } from "./pledges-lots";

/**
 * Updates only safe personal profile fields for the authenticated user.
 * Never permits updating role, requestedRole, approvalStatus, fpoId, or buyerOrgId.
 */
export async function updateOwnUserProfile(
  actor: AuthenticatedActor,
  input: {
    displayName?: string;
    district?: string;
    preferredLocale?: LocaleCode;
    primaryCommodity?: string;
  }
): Promise<RepoResult<{ profile: Partial<UserProfileRecord> }>> {
  const safeUpdates: Partial<UserProfileRecord> = stripUndefined({
    displayName: input.displayName,
    district: input.district,
    preferredLocale: input.preferredLocale,
    primaryCommodity: input.primaryCommodity,
    updatedAt: nowIso(),
  });

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await admin.db.ref(`users/${actor.uid}`).update(safeUpdates);
    return { ok: true, profile: safeUpdates };
  }

  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.userProfiles.findIndex((u) => u.uid === actor.uid);
    if (idx !== -1) {
      store.userProfiles[idx] = { ...store.userProfiles[idx]!, ...safeUpdates };
    }
    return { ok: true, profile: safeUpdates };
  });
}

/** Registers or seeds a pending/active user profile record (for tests & admin listing). */
export async function upsertUserProfileForTestOrAdmin(
  profile: UserProfileRecord
): Promise<UserProfileRecord> {
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await admin.db.ref(`users/${profile.uid}`).set(stripUndefined(profile));
    return profile;
  }
  return withMemoryLock(() => {
    const store = getMemoryStore();
    const idx = store.userProfiles.findIndex((u) => u.uid === profile.uid);
    if (idx === -1) store.userProfiles.push(profile);
    else store.userProfiles[idx] = profile;
    return profile;
  });
}

/** Lists user applications and active accounts for Admin approval review. */
export async function listAdminApplications(
  actor: AuthenticatedActor
): Promise<RepoResult<{ users: UserProfileRecord[] }>> {
  if (actor.role !== "admin" || actor.approvalStatus !== "active") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Only platform administrators can view role approval applications.",
    };
  }

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const snap = await admin.db.ref("users").get();
    const users = snap.val() ? (Object.values(snap.val()) as UserProfileRecord[]) : [];
    return { ok: true, users };
  }

  return { ok: true, users: getMemoryStore().userProfiles };
}

/**
 * Approves or rejects a pending FPO Manager or Buyer application (Admin only).
 * Establishes FPO or Buyer organisation membership and sets buyer reviewStatus when approved.
 */
export async function decideUserApplication(
  actor: AuthenticatedActor,
  targetUid: string,
  decision: "approve" | "reject",
  options?: { orgId?: string; note?: string }
): Promise<RepoResult<{ profile: UserProfileRecord }>> {
  if (actor.role !== "admin" || actor.approvalStatus !== "active") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Only platform administrators can approve or reject role applications.",
    };
  }

  const admin = getFirebaseAdmin();
  let target: UserProfileRecord | null = null;
  if (admin.configured && admin.db) {
    target = (await admin.db.ref(`users/${targetUid}`).get()).val() as UserProfileRecord | null;
  } else {
    target = getMemoryStore().userProfiles.find((u) => u.uid === targetUid) ?? null;
  }

  if (!target) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "User application not found." };
  }

  const ts = nowIso();
  let updated: UserProfileRecord;
  let newBuyerProfile: BuyerProfile | null = null;

  if (decision === "reject") {
    updated = {
      ...target,
      approvalStatus: "rejected",
      reviewNote: options?.note ?? "Application rejected by administrator.",
      updatedAt: ts,
    };
  } else if (target.requestedRole === "fpo_manager") {
    const assignedFpoId = options?.orgId || target.fpoId || makeId("fpo");
    updated = {
      ...target,
      role: "fpo_manager",
      approvalStatus: "active",
      fpoId: assignedFpoId,
      reviewNote: options?.note ?? "FPO Manager organization approved.",
      updatedAt: ts,
    };
  } else if (target.requestedRole === "buyer") {
    const assignedBuyerOrgId = options?.orgId || target.buyerOrgId || makeId("buyer");
    updated = {
      ...target,
      role: "buyer",
      approvalStatus: "active",
      buyerOrgId: assignedBuyerOrgId,
      reviewNote: options?.note ?? "Buyer business reviewed & approved.",
      updatedAt: ts,
    };
    newBuyerProfile = {
      orgId: assignedBuyerOrgId,
      orgName: target.buyerApplication?.businessName ?? target.displayName,
      businessType:
        (target.buyerApplication?.businessType as BuyerProfile["businessType"]) ??
        "wholesaler",
      district: target.buyerApplication?.district ?? target.district ?? "Pune",
      state: "Maharashtra",
      reviewStatus: "platform_reviewed",
      reviewNote: options?.note ?? "Platform reviewed via admin approval.",
      licenseReference: target.buyerApplication?.licenseNumber,
      reviewedAt: ts,
      isDemo: actor.isDemoSession,
    };
  } else {
    updated = {
      ...target,
      approvalStatus: "active",
      reviewNote: options?.note,
      updatedAt: ts,
    };
  }

  if (admin.configured && admin.db) {
    const updates: Record<string, unknown> = {
      [`users/${targetUid}`]: stripUndefined(updated),
    };
    if (decision === "approve" && updated.fpoId) {
      updates[`fpo_members/${updated.fpoId}/${targetUid}`] = true;
    }
    if (decision === "approve" && updated.buyerOrgId) {
      updates[`buyer_members/${updated.buyerOrgId}/${targetUid}`] = true;
      if (newBuyerProfile) {
        updates[`buyer_profiles/${updated.buyerOrgId}`] = stripUndefined(newBuyerProfile);
      }
    }
    await admin.db.ref().update(updates);
  } else {
    await withMemoryLock(() => {
      const store = getMemoryStore();
      const idx = store.userProfiles.findIndex((u) => u.uid === targetUid);
      if (idx !== -1) store.userProfiles[idx] = updated;
      if (newBuyerProfile && !store.buyerProfiles.some((b) => b.orgId === newBuyerProfile.orgId)) {
        store.buyerProfiles.push(newBuyerProfile);
      }
    });
  }

  await appendAudit({
    actorUserId: actor.uid,
    actorRole: actor.role,
    organizationId: updated.fpoId ?? updated.buyerOrgId ?? undefined,
    entityType: "user_application",
    entityId: targetUid,
    action: decision === "approve" ? "APPLICATION_APPROVED" : "APPLICATION_REJECTED",
    summary: `${decision.toUpperCase()} ${target.requestedRole} application for ${targetUid}.`,
  });

  return { ok: true, profile: updated };
}
