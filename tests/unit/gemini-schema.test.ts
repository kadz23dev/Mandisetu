import { describe, expect, it, vi } from "vitest";
import {
  classifyAdvisorQuery,
  validateGeminiResponse,
} from "@/domain/gemini-schema";
import { rankSellingOptions } from "@/domain/netback";

vi.mock("server-only", () => ({}));
import { generateGroundedAdvice } from "@/lib/ai/gemini";

describe("Gemini structured response validation", () => {
  it("accepts grounded valid responses and filters invalid citation IDs", () => {
    const valid = validateGeminiResponse(
      {
        headline: "Pune Market Yard shows highest estimated net payout",
        recommendedOptionLabel: "Pune Market Yard",
        whyBetter: "Lower transport and handling costs save ₹1,620 compared to Lasalgaon.",
        whyHeadlineCanMislead: "Lasalgaon headline rate is ₹80/qtl higher, but freight and 4% commission reduce net payout.",
        costImpactSummary: "Transport, loading, and packaging total ₹2,400 across 12 quintals.",
        collectiveSellingAdvice: "Pooling into Sahyadri FPO lot reaches 75/100 quintals for bulk buyer terms.",
        lotReadinessReason: "Lot is 75% ready with 3 compatible Grade A pledges.",
        missingInformation: ["Actual moisture percentage at weighbridge"],
        limitationsDisclaimer: "Estimates rely on entered transport assumptions and synthetic demo rates; not a guaranteed price.",
        citedRecordIds: ["opt-pune", "hallucinated-id"],
      },
      ["opt-pune", "opt-lasalgaon"]
    );

    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.citedRecordIds).toEqual(["opt-pune"]);
    }
  });

  it("rejects profit guarantees", () => {
    const invalid = validateGeminiResponse(
      {
        headline: "Guaranteed profit in Pune",
        recommendedOptionLabel: "Pune Market Yard",
        whyBetter: "You will get 100% guaranteed profit if you sell today.",
        whyHeadlineCanMislead: "Headline prices fluctuate daily across regional APMCs.",
        costImpactSummary: "Total costs are ₹2,400.",
        collectiveSellingAdvice: "Join FPO lot.",
        lotReadinessReason: "75% ready.",
        missingInformation: [],
        limitationsDisclaimer: "Advisory only.",
        citedRecordIds: ["opt-pune"],
      },
      ["opt-pune"]
    );

    expect(invalid.ok).toBe(false);
  });

  it("routes all 10 benchmark queries and irrelevant queries accurately", () => {
    expect(classifyAdvisorQuery("Which mandi gives me the highest net payout for 12 quintals of onion?")).toBe("NETBACK_CALCULATION");
    expect(classifyAdvisorQuery("Why is Pune better than Vashi even though Vashi has a higher market price?")).toBe("MARKET_COMPARISON");
    expect(classifyAdvisorQuery("Explain all deductions in my net payout.")).toBe("NETBACK_CALCULATION");
    expect(classifyAdvisorQuery("Is my FPO collective lot ready for buyers?")).toBe("LOT_READINESS");
    expect(classifyAdvisorQuery("How much more produce is needed to complete the lot?")).toBe("LOT_READINESS");
    expect(classifyAdvisorQuery("What happens after my pledge is approved?")).toBe("ORDER_TRACKING");
    expect(classifyAdvisorQuery("Has my payment been processed?")).toBe("ORDER_TRACKING");
    expect(classifyAdvisorQuery("मला कांदा कुठे विकल्यावर जास्त पैसे मिळतील?")).toBe("MARKET_COMPARISON");
    expect(classifyAdvisorQuery("माझ्या मालाची सामूहिक विक्री कशी होईल?")).toBe("FPO_COLLECTIVE_SELLING");
    expect(classifyAdvisorQuery("Explain today's market comparison in simple Hindi.")).toBe("MARKET_COMPARISON");
    expect(classifyAdvisorQuery("Who won the cricket match yesterday?")).toBe("GENERAL_QUESTION");
  });

  it("grounds answers in deterministic calculations, lot readiness, and order/settlement records across EN/HI/MR", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const ranked = rankSellingOptions({
      quantity: 12,
      unit: "quintal",
      farmerGrade: "Grade A",
      options: [
        {
          id: "opt-pune",
          optionType: "mandi",
          label: "Pune APMC",
          marketName: "Pune Market Yard",
          district: "Pune",
          commodityId: "onion",
          grade: "Grade A",
          unit: "quintal",
          pricePerUnitPaise: 262000,
          sourceType: "synthetic_demo",
          provider: "Demo",
          observedOn: "2026-12-09",
          retrievedAt: "2026-12-09T09:00:00+05:30",
          isDemo: true,
          costs: [
            {
              id: "tr",
              costType: "transport",
              calculationType: "fixed",
              amountValue: 240000,
              assumptionNote: "Tempo",
              sourceType: "user_input",
            },
          ],
        },
      ],
    });

    const resLot = await generateGroundedAdvice({
      locale: "mr",
      actorRole: "farmer",
      intentCategory: "LOT_READINESS",
      commodityId: "onion",
      quantity: 12,
      unit: "quintal",
      rankedOptions: ranked,
      lot: {
        id: "lot-1",
        fpoId: "fpo-1",
        fpoName: "Sahyadri FPO",
        title: "Sahyadri Red Nasik Lot",
        commodityId: "onion",
        variety: "Red Nasik",
        acceptedGrades: ["Grade A"],
        targetQuantity: 100,
        unit: "quintal",
        harvestWindowStart: "2026-12-09",
        harvestWindowEnd: "2026-12-18",
        pickupArea: "Pune",
        maxPickupRadiusKm: 40,
        status: "collecting",
        createdBy: "u1",
        createdAt: "2026-12-09",
        updatedAt: "2026-12-09",
        isDemo: true,
      },
      lotReadiness: {
        lotId: "lot-1",
        pooledQuantityQuintal: 75,
        compatibleAvailableQuintal: 75,
        excludedQuantityQuintal: 0,
        targetQuantityQuintal: 100,
        shortfallQuintal: 25,
        readinessPercent: 75,
        participantCount: 3,
        isReadyForOffer: false,
        compatiblePledges: [],
        excludedPledges: [],
        checklist: {
          hasMinimumQuantity: true,
          allAllocationsCompatible: true,
          harvestWindowAligned: true,
          pickupAreaAligned: true,
        },
      },
      offers: [],
      userQuestion: "माझ्या मालाची सामूहिक विक्री कशी होईल?",
    });

    expect(resLot.explanation.directAnswer).toContain("75/100");
    expect(resLot.explanation.directAnswer).toContain("25");

    const resOrder = await generateGroundedAdvice({
      locale: "en",
      actorRole: "farmer",
      intentCategory: "ORDER_TRACKING",
      commodityId: "onion",
      quantity: 12,
      unit: "quintal",
      rankedOptions: ranked,
      offers: [],
      settlements: [
        {
          id: "set-1",
          salesOrderId: "ord-99",
          farmerUserId: "f1",
          farmerAlias: "Ramesh",
          weighedNetQuintal: 12,
          grossAmountPaise: 3144000,
          deductions: [],
          allocatedCostsPaise: 240000,
          netPayablePaise: 2904000,
          currency: "INR",
          paymentStatus: "recorded_paid",
          recordedBy: "fpo1",
          recordedAt: "2026-12-09",
          isInformationalOnly: true,
        },
      ],
      userQuestion: "Has my payment been processed?",
    });

    expect(resOrder.explanation.directAnswer).toContain("ord-99");
    expect(resOrder.explanation.directAnswer).toContain("recorded_paid");

    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  });
});
