import "server-only";
import {
  type GeminiStructuredResponse,
  type QueryIntentCategory,
  validateGeminiResponse,
} from "@/domain/gemini-schema";
import { formatINR } from "@/domain/money";
import type {
  BuyerOffer,
  CollectiveLot,
  FarmerPledge,
  LocaleCode,
  LotReadinessSummary,
  MarketPriceRecord,
  NetbackResult,
  SalesOrder,
  SettlementEntry,
  UserRole,
} from "@/domain/types";
import { sanitizeUserText } from "@/lib/security/sanitize";

export interface GeminiContextInput {
  locale: LocaleCode;
  actorRole?: UserRole;
  intentCategory?: QueryIntentCategory;
  commodityId: string;
  quantity: number;
  unit: string;
  marketRecords?: MarketPriceRecord[];
  rankedOptions: NetbackResult[];
  lot?: CollectiveLot;
  lotReadiness?: LotReadinessSummary;
  offers: BuyerOffer[];
  pledges?: FarmerPledge[];
  orders?: SalesOrder[];
  settlements?: SettlementEntry[];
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

const MANDISETU_SYSTEM_INSTRUCTION = `You are MandiSetu AI, an intelligent agricultural market advisor for Indian farmers, FPO Managers and agricultural buyers.

Your primary responsibility is to provide accurate, practical, understandable and context-aware agricultural market guidance.

Always understand the user's role and question.

Use the trusted application context supplied with the request.

When discussing market prices, distinguish verified source data, reference data, demo data and estimates.

When discussing net realisation, use the application's calculated figures and show relevant deductions.

When discussing collective selling, explain lot compatibility, available quantity, grade and readiness.

When discussing buyer offers, only use offers the authenticated user is permitted to see.

Never invent mandi prices, buyer offers, FPO records, transaction statuses, government schemes or live market information.

If data is missing, explicitly say what is missing.

Never describe an estimated earning as guaranteed profit.

Do not repeat dashboard information without explaining its relevance to the user's question.

Provide direct answers, practical next steps and important assumptions.

Use the user's selected language. Support English, Hindi and Marathi.

Use simple language understandable to farmers who may not be technically educated.

Be concise but informative. Avoid generic motivational language.

If the question is unrelated to agriculture or MandiSetu, answer briefly where appropriate and do not pretend to have platform data.`;

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as unknown;
}

/**
 * Generates a grounded AI explanation using Gemini API (server-side only)
 * or an intent-aware deterministic multilingual fallback when GEMINI_API_KEY
 * is absent or unavailable. Gemini NEVER performs authoritative monetary math
 * or invents prices, buyers, or orders.
 */
export async function generateGroundedAdvice(
  ctx: GeminiContextInput
): Promise<GeminiAdvisorOutput> {
  const intent: QueryIntentCategory = ctx.intentCategory ?? "SELLING_RECOMMENDATION";
  const allowedIds = [
    ...ctx.rankedOptions.map((o) => o.optionId),
    ...(ctx.marketRecords ?? []).map((m) => m.id),
    ...(ctx.lot ? [ctx.lot.id] : []),
    ...ctx.offers.map((o) => o.id),
    ...(ctx.orders ?? []).map((o) => o.id),
  ];

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (apiKey) {
    const sanitizedQuestion = ctx.userQuestion
      ? sanitizeUserText(ctx.userQuestion, 350)
      : undefined;

    const promptPayload = {
      userRole: ctx.actorRole ?? "farmer",
      targetLanguage: LOCALE_LANGUAGE_NAMES[ctx.locale],
      intentCategory: intent,
      userQuestion: sanitizedQuestion ?? "Explain the best selling option and collective lot readiness.",
      produceInput: {
        commodityId: ctx.commodityId,
        quantity: ctx.quantity,
        unit: ctx.unit,
      },
      marketReferences: (ctx.marketRecords ?? []).slice(0, 6).map((m) => ({
        id: m.id,
        marketName: m.marketName,
        district: m.district,
        modalPriceINR: formatINR(m.modalPricePaise),
        unit: m.unit,
        grade: m.grade,
        sourceType: m.sourceType,
        provider: m.provider,
        observedOn: m.observedOn,
        retrievedAt: m.retrievedAt,
        isDemo: m.isDemo,
      })),
      deterministicNetbackRanked: ctx.rankedOptions.slice(0, 4).map((o) => ({
        id: o.optionId,
        marketName: o.marketName,
        rank: o.rank,
        headlinePerQuintalINR: formatINR(o.headlinePricePerQuintalPaise),
        grossINR: formatINR(o.grossValuePaise),
        totalCostsINR: formatINR(o.totalCostsPaise),
        estimatedNetINR: formatINR(o.estimatedNetPaise),
        estimatedNetPerQuintalINR: formatINR(o.estimatedNetPerQuintalPaise),
        itemisedDeductions: o.costLines.map((c) => ({
          costType: c.costType,
          amountINR: formatINR(c.computedPaise),
          note: c.assumptionNote,
          sourceType: c.sourceType,
        })),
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
            fpoName: ctx.lot.fpoName,
            status: ctx.lot.status,
            acceptedGrades: ctx.lot.acceptedGrades,
            pooledQuintal: ctx.lotReadiness?.pooledQuantityQuintal ?? 0,
            targetQuintal: ctx.lotReadiness?.targetQuantityQuintal ?? ctx.lot.targetQuantity,
            shortfallQuintal: ctx.lotReadiness?.shortfallQuintal ?? 0,
            readinessPercent: ctx.lotReadiness?.readinessPercent ?? 0,
            isReadyForOffer: ctx.lotReadiness?.isReadyForOffer ?? false,
            excludedPledges: (ctx.lotReadiness?.excludedPledges ?? []).map((e) => ({
              grade: e.pledge.grade,
              issues: e.issues.map((iss) => iss.message),
            })),
          }
        : null,
      permittedBuyerOffers: ctx.offers.slice(0, 4).map((off) => ({
        id: off.id,
        buyerName: off.buyerName,
        reviewStatus: off.buyerReviewStatus,
        pricePerUnitINR: formatINR(off.pricePerUnitPaise),
        quantity: off.quantity,
        unit: off.unit,
        pickupOrDeliveryTerms: off.pickupOrDeliveryTerms,
        paymentTerms: off.paymentTerms,
        status: off.status,
      })),
      permittedPledges: (ctx.pledges ?? []).slice(0, 5).map((p) => ({
        id: p.id,
        commodityId: p.commodityId,
        grade: p.grade,
        availableQuantity: p.availableQuantity,
        allocatedQuantity: p.allocatedQuantity,
        unit: p.unit,
        status: p.status,
      })),
      permittedOrdersAndPayouts: {
        orders: (ctx.orders ?? []).slice(0, 5).map((ord) => ({
          id: ord.id,
          lotTitle: ord.lotTitle,
          status: ord.status,
          acceptedQuantity: ord.acceptedQuantity,
          unit: ord.unit,
          agreedPriceINR: formatINR(ord.acceptedPricePaise),
        })),
        settlements: (ctx.settlements ?? []).slice(0, 5).map((s) => ({
          id: s.id,
          salesOrderId: s.salesOrderId,
          weighedNetQuintal: s.weighedNetQuintal,
          netPayableINR: formatINR(s.netPayablePaise),
          paymentStatus: s.paymentStatus,
          paymentReference: s.paymentReference ?? null,
        })),
      },
      allowedRecordIds: allowedIds,
    };

    const routingGuidance =
      intent === "NETBACK_CALCULATION" ||
      intent === "MARKET_COMPARISON" ||
      intent === "SELLING_RECOMMENDATION"
        ? "In directAnswer, follow this exact clarity order using supplied INR figures: (1) Best estimated net payout, (2) Selected market, (3) Gross sale value, (4) Itemised deductions, (5) Estimated net realisation, (6) Why it ranks higher than higher-headline options, (7) Important assumptions."
        : intent === "ORDER_TRACKING"
          ? "Answer directly from permittedOrdersAndPayouts and permittedPledges. If no matching settlement/payment exists yet, clearly state the current pledge/order stage and what step is pending."
          : intent === "LOT_READINESS" || intent === "FPO_COLLECTIVE_SELLING"
            ? "Answer directly using collectiveLot pooledQuintal, targetQuintal, shortfallQuintal, readinessPercent, and excludedPledges reasons."
            : "Answer the userQuestion directly and concisely in simple farmer-friendly language without forcing unrelated boilerplate.";

    const fullSystemPrompt = [
      MANDISETU_SYSTEM_INSTRUCTION,
      `Write ALL JSON string values naturally in ${LOCALE_LANGUAGE_NAMES[ctx.locale]} (never translate stiffly word-for-word).`,
      routingGuidance,
      "Return ONLY valid JSON matching keys: intentCategory, directAnswer, headline, recommendedOptionLabel, whyBetter, whyHeadlineCanMislead, costImpactSummary, collectiveSellingAdvice, lotReadinessReason, nextSteps (string[]), missingInformation (string[]), limitationsDisclaimer, citedRecordIds (string[]).",
    ].join("\n\n");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const isGemini25 = model.includes("2.5");

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const generationConfig: Record<string, unknown> = {
          responseMimeType: "application/json",
          temperature: 0.25,
          maxOutputTokens: 2048,
        };
        if (isGemini25 && attempt === 0) {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }

        const res = await fetch(url, {
          method: "POST",
          signal: AbortSignal.timeout(16_000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: fullSystemPrompt }] },
            contents: [
              {
                role: "user",
                parts: [{ text: JSON.stringify(promptPayload) }],
              },
            ],
            generationConfig,
          }),
        });

        if (!res.ok) {
          console.error("[gemini-advisor]", {
            stage: "http_response",
            attempt,
            status: res.status,
          });
          if ((res.status === 400 || res.status === 429 || res.status >= 500) && attempt === 0) {
            continue;
          }
          break;
        }

        const json = (await res.json()) as {
          candidates?: Array<{
            finishReason?: string;
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = json.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();
        if (rawText) {
          const parsedJson = extractJsonObject(rawText);
          const validated = validateGeminiResponse(parsedJson, allowedIds);
          if (validated.ok) {
            return {
              explanation: {
                ...validated.data,
                intentCategory: validated.data.intentCategory ?? intent,
              },
              provider: "gemini_api",
              modelUsed: model,
              disclaimer:
                "AI explanation grounded in deterministic MandiSetu calculations. Market figures are estimates/references, not guaranteed proceeds.",
            };
          }
          console.error("[gemini-advisor]", {
            stage: "schema_validation",
            reason: validated.reason,
            finishReason: json.candidates?.[0]?.finishReason,
          });
        }
        if (attempt === 0) continue;
        break;
      } catch (err) {
        console.error("[gemini-advisor]", {
          stage: "fetch_error",
          attempt,
          message: err instanceof Error ? err.message : "Unknown error",
        });
        if (attempt === 0) continue;
      }
    }
  }

  return {
    explanation: buildDeterministicFallback(ctx, allowedIds, intent),
    provider: "deterministic_fallback",
    modelUsed: "deterministic-template-v2",
    disclaimer:
      "Deterministic grounded fallback (Gemini API key unconfigured or unreachable). Figures are estimates based on listed cost assumptions.",
  };
}

function buildDeterministicFallback(
  ctx: GeminiContextInput,
  allowedIds: string[],
  intent: QueryIntentCategory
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
  const bestGross = best ? formatINR(best.grossValuePaise) : "₹0";
  const bestNet = best ? formatINR(best.estimatedNetPaise) : "₹0";
  const bestNetQtl = best ? formatINR(best.estimatedNetPerQuintalPaise) : "₹0";
  const bestCost = best ? formatINR(best.totalCostsPaise) : "₹0";
  const headName = highestHeadline?.marketName ?? bestName;
  const headRate = highestHeadline
    ? formatINR(highestHeadline.headlinePricePerQuintalPaise)
    : "₹0";
  const itemizedText = (best?.costLines ?? [])
    .map((c) => `${c.costType}: ${formatINR(c.computedPaise)}`)
    .join(", ");

  const lotPooled = ctx.lotReadiness?.pooledQuantityQuintal ?? 0;
  const lotTarget = ctx.lotReadiness?.targetQuantityQuintal ?? 100;
  const lotShortfall = ctx.lotReadiness?.shortfallQuintal ?? 0;
  const lotPct = ctx.lotReadiness?.readinessPercent ?? 0;
  const bestOffer = ctx.offers[0];
  const latestOrder = ctx.orders?.[0];
  const latestSettlement = ctx.settlements?.[0];
  const latestPledge = ctx.pledges?.[0];

  if (ctx.locale === "mr") {
    let directAnswer = `${ctx.quantity} ${ctx.unit} साठी ${bestName} येथे सर्वाधिक अंदाजित निव्वळ परतावा ${bestNet} (${bestNetQtl}/क्विंटल) मिळतो. एकूण विक्री ${bestGross} मधून ${bestCost} खर्च (${itemizedText || "वाहतूक व हमाली"}) वजा होतात.`;
    if (intent === "LOT_READINESS" || intent === "FPO_COLLECTIVE_SELLING") {
      directAnswer = ctx.lot
        ? `${ctx.lot.title} हा सामूहिक लॉट सध्या ${lotPct}% तयार आहे (${lotPooled}/${lotTarget} क्विंटल जमा). लॉट पूर्ण करण्यासाठी अजून ${lotShortfall} क्विंटल सुसंगत मालाची आवश्यकता आहे.`
        : "सध्या कोणताही सक्रिय FPO सामूहिक लॉट निवडलेला नाही.";
    } else if (intent === "ORDER_TRACKING") {
      directAnswer = latestSettlement
        ? `तुमच्या ऑर्डर (${latestSettlement.salesOrderId}) साठी ${formatINR(latestSettlement.netPayablePaise)} निव्वळ पेमेंट स्थिती: ${latestSettlement.paymentStatus}.`
        : latestOrder
          ? `ऑर्डर ${latestOrder.id} सध्या '${latestOrder.status}' टप्प्यावर आहे; वजन व सेटलमेंट नोंद झाल्यानंतर पेमेंट अद्ययावत होईल.`
          : latestPledge
            ? `तुमची प्लॅटफॉर्म नोंदणी (${latestPledge.availableQuantity} ${latestPledge.unit}) सध्या '${latestPledge.status}' स्थितीत आहे. मंजुरीनंतर FPO ती योग्य सामूहिक लॉटमध्ये जोडेल.`
            : "सध्या कोणताही नोंदवलेला पेमेंट किंवा ऑर्डर रेकॉर्ड आढळला नाही.";
    }

    return {
      intentCategory: intent,
      directAnswer,
      headline: `${bestName} येथे सर्वाधिक अंदाजित निव्वळ परतावा (${bestNet})`,
      recommendedOptionLabel: bestName,
      whyBetter: `${ctx.quantity} ${ctx.unit} साठी ${bestName} मध्ये सर्व खर्च (${bestCost}) वजा करून अंदाजे ${bestNet} (${bestNetQtl}/क्विंटल) मिळू शकतात.${second ? ` दुसऱ्या पर्यायापेक्षा (${second.marketName}) हा पर्याय अधिक फायदेशीर दिसतो.` : ""}`,
      whyHeadlineCanMislead:
        highestHeadline && best && highestHeadline.optionId !== best.optionId
          ? `${headName} चा बाजारभाव ${headRate}/क्विंटल अधिक दिसतो, पण जास्त वाहतूक आणि कमिशन खर्चामुळे हातातील निव्वळ रक्कम कमी होते.`
          : "केवळ बाजारभाव न पाहता वाहतूक, हमाली, पॅकेजिंग आणि कमिशन वजा करूनच तुलना करणे महत्त्वाचे आहे.",
      costImpactSummary: `एकूण अंदाजित खर्च ${bestCost} (${itemizedText || "वाहतूक, लोडिंग व पॅकेजिंग"}).`,
      collectiveSellingAdvice: ctx.lot
        ? `${ctx.lot.title} मध्ये सध्या ${lotPooled}/${lotTarget} क्विंटल माल जमा झाला आहे. सामूहिक विक्रीतून ${bestOffer ? `${bestOffer.buyerName} कडून ${formatINR(bestOffer.pricePerUnitPaise)}/क्विंटल ऑफर उपलब्ध आहे.` : "मोठ्या खरेदीदारांशी चांगल्या अटी मिळू शकतात."}`
        : "FPO च्या सामूहिक लॉटमध्ये सहभागी झाल्यास वाहतूक खर्च वाचू शकतो.",
      lotReadinessReason: ctx.lot
        ? `लॉट ${lotPct}% तयार आहे; लक्ष्य पूर्ण होण्यासाठी ${lotShortfall} क्विंटल शिल्लक आहे.`
        : "लॉट उपलब्धता तपासली गेली.",
      nextSteps: [
        "नेटबॅक कॅल्क्युलेटरमध्ये प्रत्यक्ष वाहतूक खर्च तपासा.",
        "सुसंगत ग्रेडसह FPO सामूहिक लॉटमध्ये सहभागी व्हा.",
      ],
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
    let directAnswer = `${ctx.quantity} ${ctx.unit} के लिए ${bestName} में सबसे अधिक अनुमानित शुद्ध आय ${bestNet} (${bestNetQtl}/क्विंटल) है। कुल मूल्य ${bestGross} में से ${bestCost} खर्च (${itemizedText || "परिवहन व लोडिंग"}) घटाए गए हैं।`;
    if (intent === "LOT_READINESS" || intent === "FPO_COLLECTIVE_SELLING") {
      directAnswer = ctx.lot
        ? `${ctx.lot.title} अभी ${lotPct}% तैयार है (${lotPooled}/${lotTarget} क्विंटल)। इसे पूरा करने के लिए ${lotShortfall} क्विंटल और संगत उपज की आवश्यकता है।`
        : "अभी कोई सक्रिय सामूहिक लॉट नहीं मिला।";
    } else if (intent === "ORDER_TRACKING") {
      directAnswer = latestSettlement
        ? `ऑर्डर ${latestSettlement.salesOrderId} के लिए ${formatINR(latestSettlement.netPayablePaise)} का भुगतान स्टेटस '${latestSettlement.paymentStatus}' है।`
        : latestOrder
          ? `ऑर्डर ${latestOrder.id} अभी '${latestOrder.status}' चरण में है; धर्मकांटा वजन के बाद भुगतान दर्ज होगा।`
          : "अभी कोई सक्रिय ऑर्डर या भुगतान रिकॉर्ड नहीं है।";
    }

    return {
      intentCategory: intent,
      directAnswer,
      headline: `${bestName} में सबसे अधिक अनुमानित शुद्ध आय (${bestNet})`,
      recommendedOptionLabel: bestName,
      whyBetter: `${ctx.quantity} ${ctx.unit} के लिए ${bestName} में सभी खर्च (${bestCost}) घटाने के बाद अनुमानित ${bestNet} (${bestNetQtl}/क्विंटल) मिल सकते हैं।`,
      whyHeadlineCanMislead:
        highestHeadline && best && highestHeadline.optionId !== best.optionId
          ? `${headName} का मंडी भाव (${headRate}/क्विंटल) ज्यादा दिखता है, लेकिन अधिक किराया और कमीशन के कारण शुद्ध आय कम हो जाती है।`
          : "सिर्फ ऊंचा मंडी भाव देखने के बजाय परिवहन, लोडिंग और कमीशन घटाकर तुलना करें।",
      costImpactSummary: `कुल अनुमानित खर्च ${bestCost} (${itemizedText || "परिवहन व हैंडलिंग"})।`,
      collectiveSellingAdvice: ctx.lot
        ? `${ctx.lot.title} में ${lotPooled}/${lotTarget} क्विंटल एकत्र हो चुका है।${bestOffer ? ` ${bestOffer.buyerName} से ${formatINR(bestOffer.pricePerUnitPaise)}/क्विंटल का प्रस्ताव मिला है।` : ""}`
        : "FPO सामूहिक लॉट से जुड़ने पर भाड़े में बचत हो सकती है।",
      lotReadinessReason: ctx.lot
        ? `लॉट ${lotPct}% तैयार है (${lotShortfall} क्विंटल शेष)। असंगत ग्रेड को अलग रखा गया है।`
        : "लॉट स्थिति जांची गई।",
      nextSteps: [
        "अपने वास्तविक भाड़े के साथ नेटबैक तुलना जांचें।",
        "FPO सामूहिक लॉट की ग्रेड और तारीख की पुष्टि करें।",
      ],
      missingInformation: [
        ...(best?.missingAssumptions ?? []),
        "वास्तविक धर्मकांटा वजन और नमी जांच अभी बाकी है।",
      ],
      limitationsDisclaimer:
        "नोट: ये आंकड़े अनुमानित हैं और डेमो/संदर्भ दरों पर आधारित हैं; यह किसी निश्चित मुनाफे की गारंटी नहीं है।",
      citedRecordIds: allowedIds.slice(0, 5),
    };
  }

  let directAnswer = `Best estimated net payout is ${bestNet} (${bestNetQtl}/qtl) at ${bestName}. From a gross value of ${bestGross}, itemised costs of ${bestCost} (${itemizedText || "transport, loading, packaging"}) are deducted.${highestHeadline && best && highestHeadline.optionId !== best.optionId ? ` ${headName} posts a higher headline price (${headRate}/qtl), but higher freight and mandi fees reduce net payout.` : ""}`;
  if (intent === "LOT_READINESS" || intent === "FPO_COLLECTIVE_SELLING") {
    directAnswer = ctx.lot
      ? `${ctx.lot.title} is currently ${lotPct}% ready (${lotPooled}/${lotTarget} qtl pooled). ${lotShortfall} qtl of compatible produce is still needed before full target completion.`
      : "No active collective lot matches this commodity yet.";
  } else if (intent === "ORDER_TRACKING") {
    directAnswer = latestSettlement
      ? `Settlement for order ${latestSettlement.salesOrderId} records ${formatINR(latestSettlement.netPayablePaise)} with payment status '${latestSettlement.paymentStatus}'.`
      : latestOrder
        ? `Order ${latestOrder.id} is currently at status '${latestOrder.status}'. Actual weighbridge recording and settlement allocation follow delivery.`
        : latestPledge
          ? `Your pledge (${latestPledge.availableQuantity} ${latestPledge.unit}) is currently '${latestPledge.status}'. Once approved, the FPO allocates it into a compatible collective lot and opens buyer offers.`
          : "No active order or settlement record was found for your account yet.";
  } else if (intent === "BUYER_OFFERS") {
    directAnswer = bestOffer
      ? `Top visible offer is from ${bestOffer.buyerName} (${bestOffer.buyerReviewStatus}) at ${formatINR(bestOffer.pricePerUnitPaise)}/${bestOffer.unit} for ${bestOffer.quantity} ${bestOffer.unit} (${bestOffer.paymentTerms}).`
      : "No active buyer offers are attached to this lot yet.";
  }

  return {
    intentCategory: intent,
    directAnswer,
    headline: `${bestName} offers highest estimated net payout (${bestNet})`,
    recommendedOptionLabel: bestName,
    whyBetter: `For ${ctx.quantity} ${ctx.unit}, ${bestName} yields an estimated ${bestNet} (${bestNetQtl}/qtl) after deducting ${bestCost} in itemised expenses.${second ? ` It ranks ahead of ${second.marketName} on net realisation.` : ""}`,
    whyHeadlineCanMislead:
      highestHeadline && best && highestHeadline.optionId !== best.optionId
        ? `${headName} shows a higher headline rate (${headRate}/qtl), but higher transport and commission reduce take-home payout.`
        : "Ranking is based on net realisation after transport, loading, packaging, and commission—not headline mandi rate alone.",
    costImpactSummary: `Total itemised costs are ${bestCost} (${itemizedText || "current assumptions"}).`,
    collectiveSellingAdvice: ctx.lot
      ? `${ctx.lot.title} has pooled ${lotPooled}/${lotTarget} qtl.${bestOffer ? ` Buyer offer from ${bestOffer.buyerName} at ${formatINR(bestOffer.pricePerUnitPaise)}/qtl includes hub pickup.` : ""}`
      : "Pooling produce through an FPO collective lot can lower per-quintal freight costs.",
    lotReadinessReason: ctx.lot
      ? `Lot is ${lotPct}% ready (${lotShortfall} qtl shortfall). Incompatible grades are kept separate.`
      : "No active collective lot selected.",
    nextSteps: [
      "Verify your actual transport and packaging costs in Netback Calculator.",
      "Submit or confirm compatible produce in the FPO Collective Lot.",
    ],
    missingInformation: [
      ...(best?.missingAssumptions ?? []),
      "Actual weighbridge weight and moisture deduction at delivery.",
    ],
    limitationsDisclaimer:
      "Disclaimer: Figures are deterministic estimates based on entered assumptions and reference/demo rates, not guaranteed earnings.",
    citedRecordIds: allowedIds.slice(0, 5),
  };
}
