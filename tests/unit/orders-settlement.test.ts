import { describe, expect, it } from "vitest";
import {
  canAcceptBuyerOffer,
  canTransitionOrderStatus,
  isOfferExpired,
} from "@/domain/orders";
import { reconcileOrderSettlement } from "@/domain/settlement";
import type { BuyerOffer, WeighmentRecord } from "@/domain/types";

describe("Order transitions & buyer offer expiry", () => {
  it("enforces valid transitions and rejects invalid jumps", () => {
    expect(canTransitionOrderStatus("offer_accepted", "collection_scheduled")).toBe(true);
    expect(canTransitionOrderStatus("collected", "weighed")).toBe(true);
    expect(canTransitionOrderStatus("offer_accepted", "settled")).toBe(false);
    expect(canTransitionOrderStatus("settled", "cancelled")).toBe(false);
  });

  it("detects expired offers and rejects acceptance", () => {
    const expiredOffer: BuyerOffer = {
      id: "off-1",
      buyerOrgId: "b1",
      buyerName: "FreshChain Traders",
      buyerReviewStatus: "platform_reviewed",
      lotId: "lot-1",
      pricePerUnitPaise: 268000,
      unit: "quintal",
      quantity: 75,
      qualityTerms: "Max 3% moisture",
      pickupOrDeliveryTerms: "FPO pickup",
      paymentTerms: "48h NEFT",
      validUntil: "2026-12-01T18:00:00Z",
      status: "submitted",
      submittedAt: "2026-11-30T10:00:00Z",
      isDemo: true,
    };

    const refNow = new Date("2026-12-09T12:00:00Z");
    expect(isOfferExpired(expiredOffer, refNow)).toBe(true);
    const acceptCheck = canAcceptBuyerOffer(expiredOffer, refNow);
    expect(acceptCheck.ok).toBe(false);
  });
});

describe("Settlement reconciliation", () => {
  it("allocates weighed net proceeds, pooled costs, and deductions accurately to the last paise", () => {
    const weighments: WeighmentRecord[] = [
      {
        id: "w1",
        salesOrderId: "ord-1",
        pledgeId: "p1",
        farmerUserId: "f1",
        farmerAlias: "Ramesh P.",
        grossQuantityQuintal: 12.4,
        tareQuantityQuintal: 0.4,
        netQuantityQuintal: 12.0,
        gradeResult: "Grade A",
        recordedBy: "fpo-1",
        recordedAt: "2026-12-09T11:00:00Z",
      },
      {
        id: "w2",
        salesOrderId: "ord-1",
        pledgeId: "p2",
        farmerUserId: "f2",
        farmerAlias: "Sunita K.",
        grossQuantityQuintal: 18.6,
        tareQuantityQuintal: 0.6,
        netQuantityQuintal: 18.0,
        gradeResult: "Grade A",
        recordedBy: "fpo-1",
        recordedAt: "2026-12-09T11:10:00Z",
      },
    ];

    const summary = reconcileOrderSettlement({
      salesOrderId: "ord-1",
      acceptedPricePerQuintalPaise: 268000, // ₹2,680/qtl
      weighments,
      pooledCostsPaise: 300000, // ₹3,000 pooled logistics
      buyerDeductions: [{ label: "Moisture 1%", amountPaise: 150000 }], // ₹1,500
      recordedBy: "fpo-1",
      recordedAt: "2026-12-09T12:00:00Z",
      paymentStatus: "recorded_paid",
      paymentReference: "DEMO-UTR-8842",
    });

    expect(summary.totalWeighedNetQuintal).toBe(30);
    expect(summary.totalGrossPaise).toBe(8040000); // 30 * 2680 = ₹80,400
    expect(summary.totalPooledCostsPaise).toBe(300000);
    expect(summary.totalDeductionsPaise).toBe(150000);
    expect(summary.totalNetPayablePaise).toBe(7590000); // ₹75,900
    expect(summary.entries[0]?.netPayablePaise).toBe(3036000); // 40% share = ₹30,360
    expect(summary.entries[1]?.netPayablePaise).toBe(4554000); // 60% share = ₹45,540
    expect(summary.entries[0]?.isInformationalOnly).toBe(true);
  });

  it("preserves exact paise sum via Hamilton remainder rounding across 3 uneven farmer weights", () => {
    const weighments: WeighmentRecord[] = [
      {
        id: "w1",
        salesOrderId: "ord-2",
        pledgeId: "p1",
        farmerUserId: "f1",
        farmerAlias: "Farmer 1",
        grossQuantityQuintal: 7,
        tareQuantityQuintal: 0,
        netQuantityQuintal: 7,
        gradeResult: "Grade A",
        recordedBy: "fpo-1",
        recordedAt: "2026-12-09T11:00:00Z",
      },
      {
        id: "w2",
        salesOrderId: "ord-2",
        pledgeId: "p2",
        farmerUserId: "f2",
        farmerAlias: "Farmer 2",
        grossQuantityQuintal: 11,
        tareQuantityQuintal: 0,
        netQuantityQuintal: 11,
        gradeResult: "Grade A",
        recordedBy: "fpo-1",
        recordedAt: "2026-12-09T11:05:00Z",
      },
      {
        id: "w3",
        salesOrderId: "ord-2",
        pledgeId: "p3",
        farmerUserId: "f3",
        farmerAlias: "Farmer 3",
        grossQuantityQuintal: 13,
        tareQuantityQuintal: 0,
        netQuantityQuintal: 13,
        gradeResult: "Grade A",
        recordedBy: "fpo-1",
        recordedAt: "2026-12-09T11:10:00Z",
      },
    ];

    const summary = reconcileOrderSettlement({
      salesOrderId: "ord-2",
      acceptedPricePerQuintalPaise: 251300,
      weighments,
      pooledCostsPaise: 100001, // Odd paise remainder test
      buyerDeductions: [{ label: "Grading", amountPaise: 33333 }],
      recordedBy: "fpo-1",
      recordedAt: "2026-12-09T12:00:00Z",
      paymentStatus: "recorded_partial",
    });

    const allocatedNetSum = summary.entries.reduce((s, e) => s + e.netPayablePaise, 0);
    expect(allocatedNetSum).toBe(summary.totalNetPayablePaise);
  });
});
