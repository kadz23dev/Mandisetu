import { describe, expect, it } from "vitest";
import { validateGeminiResponse } from "@/domain/gemini-schema";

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
});
