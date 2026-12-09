import { z } from "zod";
import { SUPPORTED_LOCALES } from "./types";

export const GeminiExplainRequestSchema = z.object({
  locale: z.enum(SUPPORTED_LOCALES).default("mr"),
  commodityId: z.string().min(1).max(60),
  quantity: z.number().positive().max(100_000),
  unit: z.enum(["kg", "quintal", "tonne"]),
  grade: z.string().max(40).optional(),
  userQuestion: z.string().max(400).optional(),
  lotId: z.string().max(80).optional(),
});

export const GeminiStructuredResponseSchema = z.object({
  headline: z.string().min(5).max(200),
  recommendedOptionLabel: z.string().min(2).max(120),
  whyBetter: z.string().min(10).max(600),
  whyHeadlineCanMislead: z.string().min(10).max(500),
  costImpactSummary: z.string().min(5).max(500),
  collectiveSellingAdvice: z.string().min(5).max(500),
  lotReadinessReason: z.string().min(5).max(400),
  missingInformation: z.array(z.string().max(200)).max(6),
  limitationsDisclaimer: z.string().min(10).max(400),
  citedRecordIds: z.array(z.string().max(100)).max(20),
});

export type GeminiStructuredResponse = z.infer<
  typeof GeminiStructuredResponseSchema
>;

const FORBIDDEN_GUARANTEE_PATTERNS = [
  /guaranteed\s+profit/i,
  /100%\s+guaranteed/i,
  /assured\s+payout/i,
  /sure\s+profit/i,
  /risk[-\s]?free\s+return/i,
  /हमखास\s+नफा/i,
  /पक्का\s+मुनाफा/i,
  /गारंटीड\s+मुनाफा/i,
];

/**
 * Validates AI-generated response against schema, disallowed profit guarantees,
 * and ensures citedRecordIds exist in the supplied context.
 */
export function validateGeminiResponse(
  raw: unknown,
  allowedRecordIds: string[]
): { ok: true; data: GeminiStructuredResponse } | { ok: false; reason: string } {
  const parsed = GeminiStructuredResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `Schema validation failed: ${parsed.error.issues[0]?.message ?? "invalid structure"}`,
    };
  }

  const combinedText = [
    parsed.data.headline,
    parsed.data.whyBetter,
    parsed.data.whyHeadlineCanMislead,
    parsed.data.costImpactSummary,
    parsed.data.collectiveSellingAdvice,
    parsed.data.lotReadinessReason,
  ].join(" ");

  for (const pattern of FORBIDDEN_GUARANTEE_PATTERNS) {
    if (pattern.test(combinedText)) {
      return {
        ok: false,
        reason: "AI response contained prohibited profit guarantee language.",
      };
    }
  }

  const allowedSet = new Set(allowedRecordIds);
  const validCitations = parsed.data.citedRecordIds.filter((id) =>
    allowedSet.has(id)
  );

  return {
    ok: true,
    data: {
      ...parsed.data,
      citedRecordIds:
        validCitations.length > 0 ? validCitations : allowedRecordIds.slice(0, 3),
    },
  };
}
