import { describe, expect, it } from "vitest";
import { rankSellingOptions } from "@/domain/netback";
import type { SellingOptionInput } from "@/domain/types";

const baseNow = new Date("2026-12-09T12:00:00+05:30");

const sampleOptions: SellingOptionInput[] = [
  {
    id: "opt-lasalgaon",
    optionType: "mandi",
    label: "Lasalgaon APMC (Higher headline, higher transport + commission)",
    marketName: "Lasalgaon APMC",
    district: "Nashik",
    commodityId: "onion",
    variety: "Red Nasik",
    grade: "Grade A",
    unit: "quintal",
    pricePerUnitPaise: 270000, // ₹2,700/qtl headline!
    sourceType: "synthetic_demo",
    provider: "DEMO Market Reference",
    observedOn: "2026-12-09",
    retrievedAt: "2026-12-09T09:00:00+05:30",
    isDemo: true,
    costs: [
      {
        id: "c1",
        costType: "transport",
        calculationType: "per_unit",
        amountValue: 26000, // ₹260/qtl
        unit: "quintal",
        assumptionNote: "180 km truck hire",
        sourceType: "user_input",
      },
      {
        id: "c2",
        costType: "commission",
        calculationType: "percentage",
        amountValue: 400, // 4%
        assumptionNote: "APMC commission + market cess",
        sourceType: "demo",
      },
      {
        id: "c3",
        costType: "loading",
        calculationType: "fixed",
        amountValue: 60000, // ₹600 fixed
        assumptionNote: "Loading/unloading labour",
        sourceType: "user_input",
      },
    ],
  },
  {
    id: "opt-pune",
    optionType: "mandi",
    label: "Pune Market Yard (Lower headline, lower costs -> higher net!)",
    marketName: "Pune Market Yard",
    district: "Pune",
    commodityId: "onion",
    variety: "Red Nasik",
    grade: "Grade A",
    unit: "quintal",
    pricePerUnitPaise: 262000, // ₹2,620/qtl
    sourceType: "synthetic_demo",
    provider: "DEMO Market Reference",
    observedOn: "2026-12-09",
    retrievedAt: "2026-12-09T09:00:00+05:30",
    isDemo: true,
    costs: [
      {
        id: "p1",
        costType: "transport",
        calculationType: "per_unit",
        amountValue: 12000, // ₹120/qtl
        unit: "quintal",
        assumptionNote: "Local pickup transport",
        sourceType: "user_input",
      },
      {
        id: "p2",
        costType: "loading",
        calculationType: "per_unit",
        amountValue: 4000, // ₹40/qtl
        unit: "quintal",
        assumptionNote: "Hamali & weighing",
        sourceType: "user_input",
      },
      {
        id: "p3",
        costType: "packaging",
        calculationType: "per_unit",
        amountValue: 4000, // ₹40/qtl
        unit: "quintal",
        assumptionNote: "Jute/mesh bags",
        sourceType: "user_input",
      },
    ],
  },
];

describe("Netback Intelligence Engine", () => {
  it("ranks by estimated net payout rather than headline price", () => {
    const ranked = rankSellingOptions({
      quantity: 12,
      unit: "quintal",
      farmerGrade: "Grade A",
      farmerVariety: "Red Nasik",
      options: sampleOptions,
      referenceNow: baseNow,
    });

    expect(ranked[0]?.optionId).toBe("opt-pune");
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[0]?.grossValuePaise).toBe(3144000); // 12 * 2620 = ₹31,440
    expect(ranked[0]?.totalCostsPaise).toBe(240000); // 12 * 200 = ₹2,400
    expect(ranked[0]?.estimatedNetPaise).toBe(2904000); // ₹29,040
    expect(ranked[0]?.estimatedNetPerQuintalPaise).toBe(242000); // ₹2,420/qtl

    expect(ranked[1]?.optionId).toBe("opt-lasalgaon");
    expect(ranked[1]?.headlinePricePerQuintalPaise).toBeGreaterThan(
      ranked[0]!.headlinePricePerQuintalPaise
    );
    expect(ranked[1]?.estimatedNetPaise).toBeLessThan(
      ranked[0]!.estimatedNetPaise
    );
    expect(ranked[0]?.whyRankedHere).toContain("higher headline price");
  });

  it("flags stale prices, grade mismatch, and missing assumptions", () => {
    const staleMissingOption: SellingOptionInput = {
      id: "opt-stale",
      optionType: "local_buyer",
      label: "Stale Local Buyer",
      marketName: "Aurangabad",
      district: "Chhatrapati Sambhajinagar",
      commodityId: "onion",
      grade: "Grade B",
      unit: "kg",
      pricePerUnitPaise: 2400, // ₹24/kg = ₹2,400/qtl
      sourceType: "buyer_quotation",
      provider: "Local Buyer",
      observedOn: "2026-12-01",
      retrievedAt: "2026-12-01T10:00:00+05:30",
      isDemo: false,
      costs: [],
    };

    const ranked = rankSellingOptions({
      quantity: 1200,
      unit: "kg",
      farmerGrade: "Grade A",
      options: [staleMissingOption],
      referenceNow: baseNow,
    });

    expect(ranked[0]?.freshness).toBe("stale");
    expect(ranked[0]?.grossValuePaise).toBe(2880000);
    expect(ranked[0]?.missingAssumptions.length).toBeGreaterThanOrEqual(2);
    expect(ranked[0]?.warnings.some((w) => w.includes("Grade mismatch"))).toBe(true);
  });

  it("rejects negative costs", () => {
    const badOption: SellingOptionInput = {
      ...sampleOptions[0]!,
      costs: [
        {
          id: "neg",
          costType: "transport",
          calculationType: "fixed",
          amountValue: -500,
          assumptionNote: "bad",
          sourceType: "user_input",
        },
      ],
    };

    expect(() =>
      rankSellingOptions({ quantity: 10, unit: "quintal", options: [badOption] })
    ).toThrow();
  });

  it("handles negative net realisation and tonne unit conversion accurately", () => {
    const lossOption: SellingOptionInput = {
      id: "opt-loss",
      optionType: "mandi",
      label: "Distant Low-Rate Mandi",
      marketName: "Distant APMC",
      district: "Nagpur",
      commodityId: "onion",
      grade: "Grade A",
      variety: "Red Nasik",
      unit: "tonne",
      pricePerUnitPaise: 1000000, // ₹10,000 / tonne = ₹1,000 / quintal
      sourceType: "synthetic_demo",
      provider: "Demo",
      observedOn: "2026-12-09",
      retrievedAt: "2026-12-09T09:00:00+05:30",
      isDemo: true,
      costs: [
        {
          id: "tr-high",
          costType: "transport",
          calculationType: "fixed",
          amountValue: 1500000, // ₹15,000 fixed truck (> ₹10,000 gross)
          assumptionNote: "Long haul",
          sourceType: "user_input",
        },
      ],
    };

    const ranked = rankSellingOptions({
      quantity: 1,
      unit: "tonne",
      farmerGrade: "Grade A",
      farmerVariety: "Red Nasik",
      options: [lossOption],
      referenceNow: baseNow,
    });

    expect(ranked[0]?.normalizedQuantityQuintal).toBe(10);
    expect(ranked[0]?.grossValuePaise).toBe(1000000);
    expect(ranked[0]?.estimatedNetPaise).toBe(-500000);
    expect(ranked[0]?.warnings.some((w) => w.toLowerCase().includes("loss") || w.toLowerCase().includes("negative"))).toBe(true);
  });
});
