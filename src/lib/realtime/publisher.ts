import "server-only";
import type { LotPledgeAllocation } from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { makeId, nowIso } from "@/lib/store/memory-store";
import type { RealtimeNotificationEvent } from "./events";

/**
 * Resolves unique contributing farmer user IDs for a given collective lot
 * so lot/offer/order events reach participating farmers without exposing private data.
 */
export async function listLotContributorUserIds(lotId: string): Promise<string[]> {
  const admin = getFirebaseAdmin();
  if (!admin.configured || !admin.db) return [];
  try {
    const snap = await admin.db
      .ref("lot_allocations")
      .orderByChild("lotId")
      .equalTo(lotId)
      .get();
    const val = snap.val() as Record<string, LotPledgeAllocation> | null;
    if (!val) return [];
    return Array.from(
      new Set(
        Object.values(val)
          .filter((a) => a.status === "active")
          .map((a) => a.farmerUserId)
      )
    );
  } catch {
    return [];
  }
}

export interface RealtimePublishInput {
  userIds?: string[];
  fpoIds?: string[];
  buyerOrgIds?: string[];
  marketplace?: boolean;
  event: Omit<RealtimeNotificationEvent, "id" | "timestamp">;
}

/**
 * Publishes scoped real-time signal events atomically to authorized Firebase RTDB
 * event streams ONLY after an authoritative server mutation has succeeded.
 * Never embeds private farmer PII, Aadhaar, GPS, or full financial payloads.
 */
export async function publishRealtimeEvents(
  input: RealtimePublishInput
): Promise<RealtimeNotificationEvent | null> {
  const admin = getFirebaseAdmin();
  const payload: RealtimeNotificationEvent = {
    ...input.event,
    id: makeId("evt"),
    timestamp: nowIso(),
  };

  if (!admin.configured || !admin.db) {
    return null;
  }

  const updates: Record<string, RealtimeNotificationEvent> = {};
  const uniqueUsers = Array.from(new Set((input.userIds ?? []).filter(Boolean)));
  const uniqueFpos = Array.from(new Set((input.fpoIds ?? []).filter(Boolean)));
  const uniqueBuyers = Array.from(
    new Set((input.buyerOrgIds ?? []).filter(Boolean))
  );

  for (const uid of uniqueUsers) {
    updates[`realtime/user_events/${uid}/${payload.id}`] = payload;
  }
  for (const fpoId of uniqueFpos) {
    updates[`realtime/fpo_events/${fpoId}/${payload.id}`] = payload;
  }
  for (const buyerOrgId of uniqueBuyers) {
    updates[`realtime/buyer_events/${buyerOrgId}/${payload.id}`] = payload;
  }
  if (input.marketplace) {
    updates[`realtime/marketplace_events/${payload.id}`] = payload;
  }

  if (Object.keys(updates).length === 0) {
    return null;
  }

  try {
    await admin.db.ref().update(updates);
    return payload;
  } catch (err) {
    console.error("[realtime-publisher]", {
      type: payload.type,
      message: err instanceof Error ? err.message : "Failed to publish event",
    });
    return null;
  }
}
