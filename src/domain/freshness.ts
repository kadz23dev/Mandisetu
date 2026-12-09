import type { FreshnessStatus, PriceSourceType } from "./types";

const MS_PER_HOUR = 60 * 60 * 1000;

export interface FreshnessEvaluation {
  status: FreshnessStatus;
  ageHours: number | null;
  isStale: boolean;
}

/**
 * Evaluates market price freshness against a reference timestamp.
 * - fresh: <= 36 hours (covers same-day / yesterday mandi reporting cycles)
 * - recent: <= 72 hours
 * - stale: > 72 hours
 */
export function evaluatePriceFreshness(
  observedOn: string,
  referenceNow: Date = new Date()
): FreshnessEvaluation {
  if (!observedOn || Number.isNaN(Date.parse(observedOn))) {
    return { status: "unknown", ageHours: null, isStale: true };
  }

  // Treat ISO date YYYY-MM-DD as end of that reporting day UTC+05:30 or noon UTC
  const parsed = observedOn.length === 10
    ? new Date(`${observedOn}T12:00:00+05:30`)
    : new Date(observedOn);

  if (Number.isNaN(parsed.getTime())) {
    return { status: "unknown", ageHours: null, isStale: true };
  }

  const diffHours = Math.max(
    0,
    Math.round(((referenceNow.getTime() - parsed.getTime()) / MS_PER_HOUR) * 10) / 10
  );

  if (diffHours <= 36) {
    return { status: "fresh", ageHours: diffHours, isStale: false };
  }
  if (diffHours <= 72) {
    return { status: "recent", ageHours: diffHours, isStale: false };
  }
  return { status: "stale", ageHours: diffHours, isStale: true };
}

export function getSourceBadgeLabel(
  sourceType: PriceSourceType,
  isDemo: boolean
): string {
  if (isDemo || sourceType === "synthetic_demo") {
    return "DEMO — SYNTHETIC ILLUSTRATIVE";
  }
  if (sourceType === "official_agmarknet") {
    return "OFFICIAL REFERENCE (AGMARKNET / DATA.GOV.IN)";
  }
  return "BUYER QUOTATION";
}
