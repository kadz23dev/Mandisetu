import "server-only";
import crypto from "node:crypto";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

interface IdempotencyEntry {
  status: number;
  body: unknown;
  createdAt: number;
}

const memoryIdempotency = new Map<string, IdempotencyEntry>();
const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 2_000;

function safeRtdbKey(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

function pruneExpired(nowMs: number): void {
  if (memoryIdempotency.size <= MAX_ENTRIES) return;
  for (const [k, entry] of memoryIdempotency.entries()) {
    if (nowMs - entry.createdAt > TTL_MS) {
      memoryIdempotency.delete(k);
    }
  }
}

export function getIdempotencyRecord(
  uid: string,
  key: string
): IdempotencyEntry | null {
  const composite = `${uid}::${key}`;
  const existing = memoryIdempotency.get(composite);
  if (!existing) return null;
  if (Date.now() - existing.createdAt > TTL_MS) {
    memoryIdempotency.delete(composite);
    return null;
  }
  return existing;
}

export async function getIdempotencyRecordAsync(
  uid: string,
  key: string
): Promise<IdempotencyEntry | null> {
  const mem = getIdempotencyRecord(uid, key);
  if (mem) return mem;

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    const snap = await admin.db
      .ref(`idempotency/${uid}/${safeRtdbKey(key)}`)
      .get();
    const val = snap.val() as IdempotencyEntry | null;
    if (val && Date.now() - val.createdAt <= TTL_MS) {
      memoryIdempotency.set(`${uid}::${key}`, val);
      return val;
    }
  }
  return null;
}

export function saveIdempotencyRecord(
  uid: string,
  key: string,
  status: number,
  body: unknown
): void {
  const now = Date.now();
  pruneExpired(now);
  const entry: IdempotencyEntry = { status, body, createdAt: now };
  memoryIdempotency.set(`${uid}::${key}`, entry);

  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    void admin.db
      .ref(`idempotency/${uid}/${safeRtdbKey(key)}`)
      .set(JSON.parse(JSON.stringify(entry)))
      .catch(() => {
        // Non-blocking audit cache write
      });
  }
}

export function clearIdempotencyForTests(): void {
  memoryIdempotency.clear();
}
