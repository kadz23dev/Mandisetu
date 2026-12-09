import "server-only";
import type { Database } from "firebase-admin/database";
import type { OrderEvent, SettlementEntry, WeighmentRecord } from "@/domain/types";
import {
  isRtdbSeededFlag,
  mapById,
  markRtdbSeededFlag,
  stripUndefined,
} from "./memory-store";
import {
  SEED_ALLOCATIONS,
  SEED_AUDIT_EVENTS,
  SEED_BUYER_OFFERS,
  SEED_BUYER_PROFILES,
  SEED_BUYER_REQUIREMENTS,
  SEED_LOTS,
  SEED_MARKET_PRICES,
  SEED_ORDER_EVENTS,
  SEED_ORDERS,
  SEED_PLEDGES,
  SEED_SETTLEMENTS,
  SEED_WEIGHMENTS,
} from "./seed-data";

function nestByOrderId<T extends { id: string; salesOrderId: string }>(
  items: T[]
): Record<string, Record<string, T>> {
  const nested: Record<string, Record<string, T>> = {};
  for (const item of items) {
    nested[item.salesOrderId] = nested[item.salesOrderId] ?? {};
    nested[item.salesOrderId]![item.id] = item;
  }
  return nested;
}

/**
 * Seeds labelled synthetic pilot data once into an empty Firebase RTDB instance.
 */
export async function ensureRtdbSeeded(db: Database): Promise<void> {
  if (isRtdbSeededFlag()) return;
  const snap = await db.ref("collective_lots").limitToFirst(1).get();
  if (!snap.exists()) {
    await db.ref().update(
      stripUndefined({
        market_prices: mapById(SEED_MARKET_PRICES, (x) => x.id),
        farmer_pledges: mapById(SEED_PLEDGES, (x) => x.id),
        collective_lots: mapById(SEED_LOTS, (x) => x.id),
        lot_allocations: mapById(SEED_ALLOCATIONS, (x) => x.id),
        buyer_profiles: mapById(SEED_BUYER_PROFILES, (x) => x.orgId),
        buyer_requirements: mapById(SEED_BUYER_REQUIREMENTS, (x) => x.id),
        buyer_offers: mapById(SEED_BUYER_OFFERS, (x) => x.id),
        sales_orders: mapById(SEED_ORDERS, (x) => x.id),
        order_events: nestByOrderId<OrderEvent>(SEED_ORDER_EVENTS),
        weighments: nestByOrderId<WeighmentRecord>(SEED_WEIGHMENTS),
        settlement_entries: nestByOrderId<SettlementEntry>(SEED_SETTLEMENTS),
        audit_events: mapById(SEED_AUDIT_EVENTS, (x) => x.id),
      })
    );
  } else {
    const priceSnap = await db.ref("market_prices").get();
    const existingPrices = (priceSnap.val() ?? {}) as Record<string, unknown>;
    const missingPrices: Record<string, unknown> = {};
    for (const item of SEED_MARKET_PRICES) {
      if (!(item.id in existingPrices)) {
        missingPrices[item.id] = item;
      }
    }
    if (Object.keys(missingPrices).length > 0) {
      await db.ref("market_prices").update(stripUndefined(missingPrices));
    }
  }
  markRtdbSeededFlag();
}
