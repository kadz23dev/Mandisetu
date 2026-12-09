import "server-only";
import crypto from "node:crypto";
import type {
  AuditEvent,
  BuyerInquiry,
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  CollectiveLot,
  Commodity,
  FarmerPledge,
  LotPledgeAllocation,
  MarketPriceRecord,
  OrderEvent,
  SalesOrder,
  SettlementEntry,
  UserProfileRecord,
  WeighmentRecord,
} from "@/domain/types";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  SEED_ALLOCATIONS,
  SEED_AUDIT_EVENTS,
  SEED_BUYER_OFFERS,
  SEED_BUYER_PROFILES,
  SEED_BUYER_REQUIREMENTS,
  SEED_COMMODITIES,
  SEED_LOTS,
  SEED_MARKET_PRICES,
  SEED_ORDER_EVENTS,
  SEED_ORDERS,
  SEED_PLEDGES,
  SEED_SETTLEMENTS,
  SEED_WEIGHMENTS,
} from "./seed-data";

export interface MemoryStoreState {
  commodities: Commodity[];
  marketPrices: MarketPriceRecord[];
  pledges: FarmerPledge[];
  lots: CollectiveLot[];
  allocations: LotPledgeAllocation[];
  buyerProfiles: BuyerProfile[];
  buyerRequirements: BuyerRequirement[];
  buyerOffers: BuyerOffer[];
  buyerInquiries: BuyerInquiry[];
  orders: SalesOrder[];
  orderEvents: OrderEvent[];
  weighments: WeighmentRecord[];
  settlements: SettlementEntry[];
  auditEvents: AuditEvent[];
  userProfiles: UserProfileRecord[];
}

const globalForStore = globalThis as unknown as {
  __mandisetuStore?: MemoryStoreState;
  __mandisetuLock?: Promise<void>;
  __mandisetuRtdbSeeded?: boolean;
};

/** Returns the singleton in-memory sandbox store for unconfigured environments and tests. */
export function getMemoryStore(): MemoryStoreState {
  if (!globalForStore.__mandisetuStore) {
    globalForStore.__mandisetuStore = {
      commodities: structuredClone(SEED_COMMODITIES),
      marketPrices: structuredClone(SEED_MARKET_PRICES),
      pledges: structuredClone(SEED_PLEDGES),
      lots: structuredClone(SEED_LOTS),
      allocations: structuredClone(SEED_ALLOCATIONS),
      buyerProfiles: structuredClone(SEED_BUYER_PROFILES),
      buyerRequirements: structuredClone(SEED_BUYER_REQUIREMENTS),
      buyerOffers: structuredClone(SEED_BUYER_OFFERS),
      buyerInquiries: [],
      orders: structuredClone(SEED_ORDERS),
      orderEvents: structuredClone(SEED_ORDER_EVENTS),
      weighments: structuredClone(SEED_WEIGHMENTS),
      settlements: structuredClone(SEED_SETTLEMENTS),
      auditEvents: structuredClone(SEED_AUDIT_EVENTS),
      userProfiles: [],
    };
  }
  return globalForStore.__mandisetuStore;
}

/** Serializes state-changing sandbox operations to prevent race conditions. */
export async function withMemoryLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const prev = globalForStore.__mandisetuLock ?? Promise.resolve();
  let release!: () => void;
  globalForStore.__mandisetuLock = new Promise<void>((res) => {
    release = res;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function resetMemoryStoreForTests(): void {
  globalForStore.__mandisetuStore = undefined;
}

export function isRtdbSeededFlag(): boolean {
  return Boolean(globalForStore.__mandisetuRtdbSeeded);
}

export function markRtdbSeededFlag(): void {
  globalForStore.__mandisetuRtdbSeeded = true;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function mapById<T>(items: T[], getKey: (item: T) => string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) {
    out[getKey(item)] = item;
  }
  return out;
}

export function flattenNestedMap<T>(raw: Record<string, Record<string, T>> | null): T[] {
  if (!raw) return [];
  const out: T[] = [];
  for (const group of Object.values(raw)) {
    if (group && typeof group === "object") {
      out.push(...Object.values(group));
    }
  }
  return out;
}

/** Appends an immutable audit trail entry to RTDB or sandbox memory. */
export async function appendAudit(event: Omit<AuditEvent, "id" | "createdAt">): Promise<void> {
  const fullEvent: AuditEvent = {
    ...event,
    id: makeId("aud"),
    createdAt: nowIso(),
  };
  const admin = getFirebaseAdmin();
  if (admin.configured && admin.db) {
    await admin.db.ref(`audit_events/${fullEvent.id}`).set(stripUndefined(fullEvent));
    return;
  }
  getMemoryStore().auditEvents.unshift(fullEvent);
}
