import "server-only";

interface IdempotencyEntry {
  status: number;
  body: unknown;
  createdAt: number;
}

const memoryIdempotency = new Map<string, IdempotencyEntry>();
const TTL_MS = 24 * 60 * 60 * 1000;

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

export function saveIdempotencyRecord(
  uid: string,
  key: string,
  status: number,
  body: unknown
): void {
  const composite = `${uid}::${key}`;
  memoryIdempotency.set(composite, {
    status,
    body,
    createdAt: Date.now(),
  });
}

export function clearIdempotencyForTests() {
  memoryIdempotency.clear();
}
