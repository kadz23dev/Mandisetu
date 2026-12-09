import "server-only";
import {
  type GeminiStructuredResponse,
  validateGeminiResponse,
} from "@/domain/gemini-schema";
import { formatINR } from "@/domain/money";
import type {
  BuyerOffer,
  CollectiveLot,
  LocaleCode,
  LotReadinessSummary,
  NetbackResult,
} from "@/domain/types";
import { sanitizeUserText } from "@/lib/security/sanitize";

export interface GeminiContextInput {
  locale: LocaleCode;
  commodityId: string;
  quantity: number;
  unit: string;
  rankedOptions: NetbackResult[];
  lot?: CollectiveLot;
  lotReadiness?: LotReadinessSummary;
  offers: BuyerOffer[];
  userQuestion?: string;
}

export interface GeminiAdvisorOutput {
  explanation: GeminiStructuredResponse;
  provider: "gemini_api" | "deterministic_fallback";
  modelUsed: string;
  disclaimer: string;
}

const LOCALE_LANGUAGE_NAMES: Record<LocaleCode, string> = {
  mr: "Marathi (मराठी)",
  hi: "Hindi (हिन्दी)",
  en: "English",
  gu: "Gujarati (ગુજરાતી)",
  pa: "Punjabi (ਪੰਜਾਬੀ)",
  ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)",
  kn: "Kannada (ಕನ್ನಡ)",
  bn: "Bengali (বাংলা)",
  or: "Odia (ଓଡ଼ିଆ)",
  ml: "Malayalam (മലയാളം)",
};

/**
 * Generates a grounded AI explanation using Gemini API (server-side only)
 * or a deterministic multilingual fallback when GEMINI_API_KEY is absent or fails.
 * Gemini NEVER performs authoritative monetary math or invents prices/buyers.
 */
export async function generateGroundedAdvice(
  ctx: GeminiContextInput
): Promise<GeminiAdvisorOutput> {
  const allowedIds = [
    ...ctx.rankedOptions.map((o) => o.optionId),
    ...(ctx.lot ? [ctx.lot.id] : []),
    ...ctx.offers.map((o) => o.id),
  ];

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (apiKey) {
    try {
      const promptPayload = {
        language: LOCALE_LANGUAGE_NAMES[ctx.locale],
        farmerProduce: {
          commodityId: ctx.commodityId,
          quantity: ctx.quantity,
          unit: ctx.unit,
          question: ctx.userQuestion
            ? sanitizeUserText(ctx.userQuestion, 300)
            : undefined,
        },
        deterministicNetbackRanked: ctx.rankedOptions.slice(0, 4).map((o) => ({
          id: o.optionId,
          marketName: o.marketName,
          rank: o.rank,
          headlinePerQuintalINR: formatINR(o.headlinePricePerQuintalPaise),
          grossINR: formatINR(o.grossValuePaise),
          totalCostsINR: formatINR(o.totalCostsPaise),
          estimatedNetINR: formatINR(o.estimatedNetPaise),
          estimatedNetPerQuintalINR: formatINR(o.estimatedNetPerQuintalPaise),
          observedOn: o.observedOn,
          freshness: o.freshness,
          isDemo: o.isDemo,
          warnings: o.warnings,
          missingAssumptions: o.missingAssumptions,
        })),
        collectiveLot: ctx.lot
          ? {
              id: ctx.lot.id,
              title: ctx.lot.title,
              status: ctx.lot.status,
              pooledQuintal: ctx.lotReadiness?.pooledQuantityQuintal ?? 0,
              targetQuintal: ctx.lotReadiness?.targetQuantityQuintal ?? ctx.lot.targetQuantity,
              shortfallQuintal: ctx.lotReadiness?.shortfallQuintal ?? 0,
              isReadyForOffer: ctx.lotReadiness?.isReadyForOffer ?? false,
              excludedCount: ctx.lotReadiness?.excludedPledges.length ?? 0,
            }
          : null,
        buyerOffers: ctx.offers.slice(0, 3).map((off) => ({
          id: off.id,
          buyerName: off.buyerName,
          reviewStatus: off.buyerReviewStatus,
          pricePerUnitINR: formatINR(off.pricePerUnitPaise),
          pickupOrDeliveryTerms: off.pickupOrDeliveryTerms,
          paymentTerms: off.paymentTerms,
        })),
        allowedRecordIds: allowedIds,
      };

      const systemInstruction = [
        "You are MandiSetu's Agricultural Market Intelligence Explainer.",
        `Write ALL JSON string values in simple, farmer-friendly ${LOCALE_LANGUAGE_NAMES[ctx.locale]}.`,
        "STRICT RULES:",
        "1. Use ONLY numbers, markets, lots, and buyer offers present in the supplied JSON.",
        "2. NEVER invent prices, buyers, or dates. NEVER change deterministic calculations.",
        "3. NEVER promise guaranteed profit or assured payout.",
        "4. Explicitly distinguish verified/demo estimates from guarantees and list missing information.",
        "5. Output ONLY valid JSON matching the schema keys: headline, recommendedOptionLabel, whyBetter, whyHeadlineCanMislead, costImpactSummary, collectiveSellingAdvice, lotReadinessReason, missingInformation (string[]), limitationsDisclaimer, citedRecordIds (string[]).",
      ].join("\n");

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(12_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: "user",
              parts: [{ text: JSON.stringify(promptPayload) }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsedJson = JSON.parse(rawText) as unknown;
          const validated = validateGeminiResponse(parsedJson, allowedIds);
          if (validated.ok) {
            return {
              explanation: validated.data,
              provider: "gemini_api",
              modelUsed: model,
              disclaimer:
                "AI explanation grounded in deterministic MandiSetu calculations. Market figures are estimates/references, not guaranteed proceeds.",
            };
          }
        }
      }
    } catch {
      // Fallback cleanly to deterministic explainer below
    }
  }

  return {
    explanation: buildDeterministicFallback(ctx, allowedIds),
    provider: "deterministic_fallback",
    modelUsed: "deterministic-template-v1",
    disclaimer:
      "Deterministic fallback explanation (Gemini API key unconfigured or unreachable). Figures are estimates based on listed cost assumptions.",
  };
}

function buildDeterministicFallback(
  ctx: GeminiContextInput,
  allowedIds: string[]
): GeminiStructuredResponse {
  const best = ctx.rankedOptions[0];
  const second = ctx.rankedOptions[1];
  const highestHeadline = ctx.rankedOptions.reduce(
    (acc, cur) =>
      cur.headlinePricePerQuintalPaise > acc.headlinePricePerQuintalPaise
        ? cur
        : acc,
    ctx.rankedOptions[0]!
  );

  const bestName = best?.marketName ?? "Pune Market Yard";
  const bestNet = best ? formatINR(best.estimatedNetPaise) : "₹0";
  const bestNetQtl = best ? formatINR(best.estimatedNetPerQuintalPaise) : "₹0";
  const bestCost = best ? formatINR(best.totalCostsPaise) : "₹0";
  const headName = highestHeadline?.marketName ?? bestName;
  const headRate = highestHeadline
    ? formatINR(highestHeadline.headlinePricePerQuintalPaise)
    : "₹0";

  const lotPooled = ctx.lotReadiness?.pooledQuantityQuintal ?? 0;
  const lotTarget = ctx.lotReadiness?.targetQuantityQuintal ?? 100;
  const lotShortfall = ctx.lotReadiness?.shortfallQuintal ?? 0;
  const bestOffer = ctx.offers[0];

  if (ctx.locale === "mr") {
    return {
      headline: `${bestName} येथे सर्वाधिक अंदाजित निव्वळ परतावा (${bestNet})`,
      recommendedOptionLabel: bestName,
      whyBetter: `${ctx.quantity} ${ctx.unit} साठी ${bestName} मध्ये सर्व खर्च (${bestCost}) वजा करून अंदाजे ${bestNet} (${bestNetQtl}/क्विंटल) मिळू शकतात.${second ? ` दुसऱ्या पर्यायापेक्षा (${second.marketName}) हा पर्याय अधिक फायदेशीर दिसतो.` : ""}`,
      whyHeadlineCanMislead:
        highestHeadline && best && highestHeadline.optionId !== best.optionId
          ? `${headName} चा बाजारभाव ${headRate}/क्विंटल अधिक दिसतो, पण जास्त वाहतूक आणि कमिशन खर्चामुळे हातातील निव्वळ रक्कम कमी होते.`
          : "केवळ बाजारभाव न पाहता वाहतूक, हमाली, पॅकेजिंग आणि कमिशन वजा करूनच तुलना करणे महत्त्वाचे आहे.",
      costImpactSummary: `एकूण अंदाजित खर्च ${bestCost} आहे (वाहतूक, लोडिंग व पॅकेजिंग गृहीतकांसह).`,
      collectiveSellingAdvice: ctx.lot
        ? `${ctx.lot.title} मध्ये सध्या ${lotPooled}/${lotTarget} क्विंटल माल जमा झाला आहे. सामूहिक विक्रीतून ${bestOffer ? `${bestOffer.buyerName} कडून ${formatINR(bestOffer.pricePerUnitPaise)}/क्विंटल ऑफर उपलब्ध आहे.` : "मोठ्या खरेदीदारांशी चांगल्या अटी मिळू शकतात."}`
        : "FPO च्या सामूहिक लॉटमध्ये सहभागी झाल्यास वाहतूक खर्च वाचू शकतो.",
      lotReadinessReason: ctx.lot
        ? `लॉट ${ctx.lotReadiness?.readinessPercent ?? 0}% तयार आहे; लक्ष्य पूर्ण होण्यासाठी ${lotShortfall} क्विंटल शिल्लक आहे. विसंगत ग्रेडचा माल वेगळा ठेवला आहे.`
        : "लॉट उपलब्धता तपासली गेली.",
      missingInformation: [
        ...(best?.missingAssumptions ?? []),
        "प्रत्यक्ष काटा वजन व ओलावा तपासणी अद्याप बाकी आहे.",
      ],
      limitationsDisclaimer:
        "टीप: सर्व रकमा अंदाजित आहेत आणि सिंथेटिक डेमो/संदर्भ दरांवर आधारित आहेत; ही हमी दिलेली विक्री किंमत नाही.",
      citedRecordIds: allowedIds.slice(0, 5),
    };
  }

  if (ctx.locale === "hi") {
    return {
      headline: `${bestName} में सबसे अधिक अनुमानित शुद्ध आय (${bestNet})`,
      recommendedOptionLabel: bestName,
      whyBetter: `${ctx.quantity} ${ctx.unit} के लिए ${bestName} में सभी खर्च (${bestCost}) घटाने के बाद अनुमानित ${bestNet} (${bestNetQtl}/क्विंटल) मिल सकते हैं।`,
      whyHeadlineCanMislead:
        highestHeadline && best && highestHeadline.optionId !== best.optionId
          ? `${headName} का मंडी भाव (${headRate}/क्विंटल) ज्यादा दिखता है, लेकिन अधिक किराया और कमीशन के कारण शुद्ध आय कम हो जाती है।`
          : "सिर्फ ऊंचा मंडी भाव देखने के बजाय परिवहन, लोडिंग और कमीशन घटाकर तुलना करें।",
      costImpactSummary: `कुल अनुमानित खर्च ${bestCost} है।`,
      collectiveSellingAdvice: ctx.lot
        ? `${ctx.lot.title} में ${lotPooled}/${lotTarget} क्विंटल एकत्र हो चुका है।${bestOffer ? ` ${bestOffer.buyerName} से ${formatINR(bestOffer.pricePerUnitPaise)}/क्विंटल का प्रस्ताव मिला है।` : ""}`
        : "FPO सामूहिक लॉट से जुड़ने पर भाड़े में बचत हो सकती है।",
      lotReadinessReason: ctx.lot
        ? `लॉट ${ctx.lotReadiness?.readinessPercent ?? 0}% तैयार है (${lotShortfall} क्विंटल शेष)। असंगत ग्रेड को अलग रखा गया है।`
        : "लॉट स्थिति जांची गई।",
      missingInformation: [
        ...(best?.missingAssumptions ?? []),
        "वास्तविक धर्मकांटा वजन और नमी जांच अभी बाकी है।",
      ],
      limitationsDisclaimer:
        "नोट: ये आंकड़े अनुमानित हैं और डेमो/संदर्भ दरों पर आधारित हैं; यह किसी निश्चित मुनाफे की गारंटी नहीं है।",
      citedRecordIds: allowedIds.slice(0, 5),
    };
  }

  return {
    headline: `${bestName} offers highest estimated net payout (${bestNet})`,
    recommendedOptionLabel: bestName,
    whyBetter: `For ${ctx.quantity} ${ctx.unit}, ${bestName} yields an estimated ${bestNet} (${bestNetQtl}/qtl) after deducting ${bestCost} in itemised expenses.${second ? ` It ranks ahead of ${second.marketName} on net realisation.` : ""}`,
    whyHeadlineCanMislead:
      highestHeadline && best && highestHeadline.optionId !== best.optionId
        ? `${headName} shows a higher headline rate (${headRate}/qtl), but higher transport and commission reduce take-home payout.`
        : "Ranking is based on net realisation after transport, loading, packaging, and commission—not headline mandi rate alone.",
    costImpactSummary: `Total itemised costs are ${bestCost} under current assumptions.`,
    collectiveSellingAdvice: ctx.lot
      ? `${ctx.lot.title} has pooled ${lotPooled}/${lotTarget} qtl.${bestOffer ? ` Buyer offer from ${bestOffer.buyerName} at ${formatINR(bestOffer.pricePerUnitPaise)}/qtl includes hub pickup.` : ""}`
      : "Pooling produce through an FPO collective lot can lower per-quintal freight costs.",
    lotReadinessReason: ctx.lot
      ? `Lot is ${ctx.lotReadiness?.readinessPercent ?? 0}% ready (${lotShortfall} qtl shortfall). Incompatible grades are kept separate.`
      : "No active collective lot selected.",
    missingInformation: [
      ...(best?.missingAssumptions ?? []),
      "Actual weighbridge weight and moisture deduction at delivery.",
    ],
    limitationsDisclaimer:
      "Disclaimer: Figures are deterministic estimates based on entered assumptions and reference/demo rates, not guaranteed earnings.",
    citedRecordIds: allowedIds.slice(0, 5),
  };
}
