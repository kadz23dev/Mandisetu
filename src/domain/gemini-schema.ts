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

export const QUERY_INTENT_CATEGORIES = [
  "MARKET_PRICE",
  "MARKET_COMPARISON",
  "NETBACK_CALCULATION",
  "SELLING_RECOMMENDATION",
  "FPO_COLLECTIVE_SELLING",
  "LOT_READINESS",
  "BUYER_OFFERS",
  "ORDER_TRACKING",
  "AGRICULTURAL_GUIDANCE",
  "GENERAL_QUESTION",
] as const;

export type QueryIntentCategory = (typeof QUERY_INTENT_CATEGORIES)[number];

/**
 * Classifies a farmer/FPO/buyer question across English, Hindi, and Marathi
 * into a deterministic routing category in O(1) time.
 */
export function classifyAdvisorQuery(question?: string): QueryIntentCategory {
  const q = (question ?? "").trim().toLowerCase();
  if (!q) return "SELLING_RECOMMENDATION";

  if (/(deduction|netback|net payout|transport|commission|cost|वजावट|खर्च|कटौती|शुद्ध|निव्वळ)/i.test(q)) {
    return "NETBACK_CALCULATION";
  }
  if (/(payment|processed|settled|settlement|weighment|order|dispatch|delivered|approved|पेमेंट|भुगतान|पैसे आले|निकाल|वजन|ऑर्डर|मंजूर)/i.test(q)) {
    return "ORDER_TRACKING";
  }
  if (/(ready|readiness|shortfall|more produce|complete the lot|कितना और|तयार|शिल्लक|कमी|लॉट पूर्ण)/i.test(q)) {
    return "LOT_READINESS";
  }
  if (/(collective|fpo|pool|सामूहिक|समूह|एफपीओ)/i.test(q)) {
    return "FPO_COLLECTIVE_SELLING";
  }
  if (/(buyer|offer|bid|खरेदीदार|खरीदार|बोली|ऑफर)/i.test(q)) {
    return "BUYER_OFFERS";
  }
  if (/(compare|comparison|better than|vs|versus|तुलना|जास्त पैसे|अधिक)/i.test(q)) {
    return "MARKET_COMPARISON";
  }
  if (/(which mandi|where.*sell|कुठे विक|कहाँ बेच|recommend|सल्ला|सलाह)/i.test(q)) {
    return "SELLING_RECOMMENDATION";
  }
  if (/(price|rate|mandi|भाव|दर|किंमत)/i.test(q)) {
    return "MARKET_PRICE";
  }
  if (/(pest|soil|fertilizer|irrigation|harvest|moisture|storage|cure|रोग|खत|पाणी|सिंचाई|साठवण|कीड|फसल|पीक)/i.test(q)) {
    return "AGRICULTURAL_GUIDANCE";
  }
  return "GENERAL_QUESTION";
}

export const GeminiStructuredResponseSchema = z.object({
  intentCategory: z.enum(QUERY_INTENT_CATEGORIES).optional(),
  directAnswer: z.string().min(5).max(2400).optional(),
  headline: z.string().min(3).max(240),
  recommendedOptionLabel: z.string().min(2).max(140).default("MandiSetu Market Analysis"),
  whyBetter: z.string().min(3).max(1200).default("Based on available market and cost data."),
  whyHeadlineCanMislead: z
    .string()
    .min(3)
    .max(1000)
    .default("Compare net realisation after transport, handling, and commission rather than headline rate alone."),
  costImpactSummary: z
    .string()
    .min(3)
    .max(1000)
    .default("Itemised transport, loading, packaging, and commission costs are deducted from gross value."),
  collectiveSellingAdvice: z
    .string()
    .min(3)
    .max(1000)
    .default("Check compatible FPO collective lots to share transport and improve buyer terms."),
  lotReadinessReason: z
    .string()
    .min(2)
    .max(800)
    .default("Lot compatibility depends on commodity, grade, and harvest window."),
  nextSteps: z.array(z.string().max(300)).max(6).optional(),
  missingInformation: z.array(z.string().max(240)).max(8).default([]),
  limitationsDisclaimer: z
    .string()
    .min(5)
    .max(500)
    .default("Figures are estimates based on available reference/demo data and entered assumptions, not guaranteed payouts."),
  citedRecordIds: z.array(z.string().max(100)).max(20).default([]),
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
    parsed.data.directAnswer ?? "",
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
