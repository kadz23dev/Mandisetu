import "server-only";
import { evaluatePriceFreshness } from "@/domain/freshness";
import { toPaise } from "@/domain/money";
import type { FreshnessStatus, MarketPriceRecord } from "@/domain/types";
import { listMarketPricesFromStore } from "@/lib/store/repository";

interface MarketCacheEntry {
  records: MarketPriceRecord[];
  fetchedAt: number;
  providerUsed: "agmarknet_live" | "synthetic_demo";
  notice: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes for public reference prices
let marketCache: MarketCacheEntry | null = null;

export interface MarketPriceWithFreshness extends MarketPriceRecord {
  freshness: FreshnessStatus;
  ageHours: number | null;
}

export interface MarketFeedResult {
  records: MarketPriceWithFreshness[];
  providerUsed: "agmarknet_live" | "synthetic_demo";
  notice: string;
  fetchedAt: string;
}

/**
 * Fetches market reference prices:
 * - Only attempts AGMARKNET / data.gov.in if MARKET_DATA_API_KEY & MARKET_DATA_PROVIDER='data.gov.in' are configured.
 * - Otherwise returns clearly labelled synthetic demo records without faking live connectivity.
 */
export async function getMarketPricesWithFreshness(filters?: {
  commodityId?: string;
  district?: string;
  grade?: string;
}): Promise<MarketFeedResult> {
  const now = Date.now();
  if (!marketCache || now - marketCache.fetchedAt > CACHE_TTL_MS) {
    marketCache = await loadMarketFeed();
  }

  let filtered = marketCache.records;
  if (filters?.commodityId) {
    filtered = filtered.filter(
      (r) => r.commodityId.toLowerCase() === filters.commodityId!.toLowerCase()
    );
  }
  if (filters?.district) {
    const q = filters.district.toLowerCase();
    filtered = filtered.filter(
      (r) =>
        r.district.toLowerCase().includes(q) ||
        r.marketName.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q)
    );
  }
  if (filters?.grade) {
    const g = filters.grade.toLowerCase();
    filtered = filtered.filter((r) => (r.grade ?? "").toLowerCase() === g);
  }

  const refNow = new Date();
  const enriched: MarketPriceWithFreshness[] = filtered.map((r) => {
    const evalRes = evaluatePriceFreshness(r.observedOn, refNow);
    return {
      ...r,
      freshness: evalRes.status,
      ageHours: evalRes.ageHours,
    };
  });

  return {
    records: enriched,
    providerUsed: marketCache.providerUsed,
    notice: marketCache.notice,
    fetchedAt: new Date(marketCache.fetchedAt).toISOString(),
  };
}

async function loadMarketFeed(): Promise<MarketCacheEntry> {
  const apiKey = process.env.MARKET_DATA_API_KEY;
  const provider = process.env.MARKET_DATA_PROVIDER;
  const resourceId =
    process.env.DATA_GOV_IN_RESOURCE_ID ||
    "9ef84268-d588-465a-a308-a864a43d0070";

  if (apiKey && provider === "data.gov.in") {
    try {
      const url = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=25&filters[state]=Maharashtra`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          records?: Array<Record<string, string>>;
        };
        const mapped = mapDataGovRecords(json.records ?? []);
        if (mapped.length > 0) {
          return {
            records: mapped,
            fetchedAt: Date.now(),
            providerUsed: "agmarknet_live",
            notice:
              "Live AGMARKNET / data.gov.in reference prices (reference only, not guaranteed transaction rates).",
          };
        }
      }
    } catch {
      // Graceful fallback to labelled synthetic demo records
    }
  }

  const demoRecords = await listMarketPricesFromStore();
  return {
    records: demoRecords,
    fetchedAt: Date.now(),
    providerUsed: "synthetic_demo",
    notice:
      "DEMO MODE — Synthetic illustrative market records (not live AGMARKNET data).",
  };
}

function mapDataGovRecords(
  rows: Array<Record<string, string>>
): MarketPriceRecord[] {
  const result: MarketPriceRecord[] = [];
  const retrievedAt = new Date().toISOString();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const modal = Number(row.modal_price);
    const min = Number(row.min_price);
    const max = Number(row.max_price);
    if (!Number.isFinite(modal) || modal <= 0) continue;

    const commodityRaw = (row.commodity ?? "").toLowerCase();
    const commodityId = commodityRaw.includes("onion")
      ? "onion"
      : commodityRaw.includes("soy")
        ? "soybean"
        : commodityRaw.includes("turmeric")
          ? "turmeric"
          : commodityRaw.includes("tomato")
            ? "tomato"
            : commodityRaw.includes("wheat")
              ? "wheat"
              : commodityRaw || "other";

    result.push({
      id: `agm-${i}-${row.market ?? "mkt"}`,
      provider: "AGMARKNET / data.gov.in",
      sourceType: "official_agmarknet",
      sourceRecordId: `DGOV-${row.market ?? i}-${row.arrival_date ?? ""}`,
      marketName: row.market ?? "Unknown APMC",
      district: row.district ?? "",
      state: row.state ?? "Maharashtra",
      commodityId,
      commodityName: row.commodity ?? "Commodity",
      variety: row.variety || undefined,
      grade: row.grade || undefined,
      unit: "quintal",
      minPricePaise: Number.isFinite(min) ? toPaise(min) : toPaise(modal),
      maxPricePaise: Number.isFinite(max) ? toPaise(max) : toPaise(modal),
      modalPricePaise: toPaise(modal),
      currency: "INR",
      observedOn: normalizeDate(row.arrival_date),
      retrievedAt,
      isDemo: false,
      sourceUrl: "https://data.gov.in",
    });
  }
  return result;
}

function normalizeDate(raw?: string): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  // data.gov.in often returns DD/MM/YYYY
  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  return raw.slice(0, 10);
}
