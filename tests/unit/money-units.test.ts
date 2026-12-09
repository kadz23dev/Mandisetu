import { describe, expect, it } from "vitest";
import {
  allocateProportionalPaise,
  applyBasisPoints,
  formatINR,
  fromPaise,
  multiplyPaiseByQuantity,
  toPaise,
} from "@/domain/money";
import { convertPricePerUnitPaise, convertQuantity } from "@/domain/units";
import { evaluatePriceFreshness } from "@/domain/freshness";

describe("money utilities (integer paise)", () => {
  it("converts rupees to exact integer paise and back", () => {
    expect(toPaise(2420.5)).toBe(242050);
    expect(fromPaise(242050)).toBe(2420.5);
    expect(formatINR(2904000)).toBe("₹29,040");
  });

  it("multiplies paise per unit by fractional quantities without float drift", () => {
    expect(multiplyPaiseByQuantity(262000, 12)).toBe(3144000);
    expect(multiplyPaiseByQuantity(255000, 12.5)).toBe(3187500);
    expect(applyBasisPoints(1000000, 250)).toBe(25000); // 2.5% of ₹10,000 = ₹250
  });

  it("allocates proportional paise with exact Hamilton remainder conservation", () => {
    const shares = allocateProportionalPaise(100, [1, 1, 1]);
    expect(shares).toEqual([34, 33, 33]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100);

    const uneven = allocateProportionalPaise(10000, [12.5, 18.2, 9.3]);
    expect(uneven.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it("rejects negative quantities", () => {
    expect(() => multiplyPaiseByQuantity(1000, -1)).toThrow();
  });
});

describe("unit conversions", () => {
  it("converts between kg, quintal, and tonne accurately", () => {
    expect(convertQuantity(1200, "kg", "quintal")).toBe(12);
    expect(convertQuantity(1.2, "tonne", "quintal")).toBe(12);
    expect(convertQuantity(12, "quintal", "kg")).toBe(1200);
  });

  it("converts unit prices accurately", () => {
    // ₹25/kg = ₹2,500/quintal = ₹25,000/tonne
    expect(convertPricePerUnitPaise(2500, "kg", "quintal")).toBe(250000);
    expect(convertPricePerUnitPaise(250000, "quintal", "tonne")).toBe(2500000);
  });
});

describe("market price freshness", () => {
  it("labels fresh, recent, stale, and invalid dates accurately", () => {
    const now = new Date("2026-12-09T14:00:00+05:30");
    expect(evaluatePriceFreshness("2026-12-09", now).status).toBe("fresh");
    expect(evaluatePriceFreshness("2026-12-07", now).status).toBe("recent");
    expect(evaluatePriceFreshness("2026-12-01", now).status).toBe("stale");
    expect(evaluatePriceFreshness("not-a-date", now).status).toBe("unknown");
  });
});
