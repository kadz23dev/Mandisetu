"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  PackageSearch,
  Plus,
  Search,
  ShieldAlert,
  Store,
  Tag,
  Truck,
} from "lucide-react";
import { formatINR } from "@/domain/money";
import type {
  BuyerInquiry,
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  BuyerReviewStatus,
  CollectiveLot,
  OrderEvent,
  SalesOrder,
} from "@/domain/types";
import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { SignInPromptCard } from "@/components/auth/SignInPromptCard";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";

function reviewBadgeStyle(status: BuyerReviewStatus): string {
  switch (status) {
    case "platform_reviewed":
      return "bg-emerald-100 text-emerald-950 border-emerald-300";
    case "documents_submitted":
      return "bg-amber-100 text-amber-950 border-amber-300";
    case "rejected":
    case "suspended":
      return "bg-red-100 text-red-950 border-red-300";
    default:
      return "bg-neutral-100 text-neutral-800 border-neutral-300";
  }
}

export default function BuyersPage() {
  const { t, actor, firebaseConfigured, switchDemoRole } = useAppContext();
  const [profiles, setProfiles] = useState<BuyerProfile[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [inquiries, setInquiries] = useState<BuyerInquiry[]>([]);
  const [lots, setLots] = useState<CollectiveLot[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [orderEvents, setOrderEvents] = useState<OrderEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Browse Produce filters
  const [lotSearch, setLotSearch] = useState("");
  const [lotCommFilter, setLotCommFilter] = useState("all");
  const [lotGradeFilter, setLotGradeFilter] = useState("all");
  const [lotMinQty, setLotMinQty] = useState(0);
  const [lotSort, setLotSort] = useState<"qty_desc" | "qty_asc">("qty_desc");
  const [offerFilter, setOfferFilter] = useState<"all" | "submitted" | "accepted" | "rejected" | "withdrawn">("all");

  // Farmer / FPO buyer connectivity inquiry form
  const [inqBuyerId, setInqBuyerId] = useState("buyer-freshchain");
  const [inqCommodity, setInqCommodity] = useState("onion");
  const [inqQty, setInqQty] = useState(12);
  const [inqMessage, setInqMessage] = useState(
    "Grade A Red Nasik onion ready for pickup/FPO pooling."
  );

  // Buyer submit offer form
  const [offerLotId, setOfferLotId] = useState("lot-pune-onion-01");
  const [offerPrice, setOfferPrice] = useState(2720);
  const [offerQty, setOfferQty] = useState(75);
  const [offerQuality, setOfferQuality] = useState("Grade A Red Nasik, <=2% moisture loss");
  const [offerPickup, setOfferPickup] = useState("Buyer pickup from FPO hub");
  const [offerPayment, setOfferPayment] = useState("48h NEFT after weighbridge slip");

  // Buyer create purchase requirement form
  const [reqCommodity, setReqCommodity] = useState("onion");
  const [reqVariety, setReqVariety] = useState("Red Nasik");
  const [reqGrade, setReqGrade] = useState("Grade A");
  const [reqQty, setReqQty] = useState(100);
  const [reqArea, setReqArea] = useState("Vashi APMC, Navi Mumbai");
  const [reqPrice, setReqPrice] = useState(2680);
  const [reqWinStart, setReqWinStart] = useState("2026-12-10");
  const [reqWinEnd, setReqWinEnd] = useState("2026-12-20");
  const [reqTerms, setReqTerms] = useState("48h NEFT after weighbridge slip, breathable mesh bags");

  const loadData = useCallback(async () => {
    if (firebaseConfigured && !actor) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [bRes, lRes, oRes] = await Promise.all([
        fetch("/api/buyer/marketplace", { cache: "no-store" }),
        fetch("/api/fpo/lots", { cache: "no-store" }),
        fetch("/api/fpo/orders", { cache: "no-store" }),
      ]);
      if (bRes.ok) {
        const bd = (await bRes.json()) as {
          profiles: BuyerProfile[];
          requirements: BuyerRequirement[];
          offers: BuyerOffer[];
          inquiries?: BuyerInquiry[];
        };
        setProfiles(bd.profiles);
        setRequirements(bd.requirements);
        setOffers(bd.offers);
        setInquiries(bd.inquiries ?? []);
      }
      if (lRes.ok) {
        const ld = (await lRes.json()) as { lots: Array<{ lot: CollectiveLot }> };
        setLots(ld.lots.map((x) => x.lot));
      }
      if (oRes.ok) {
        const od = (await oRes.json()) as {
          orders?: SalesOrder[];
          events?: OrderEvent[];
        };
        setOrders(od.orders ?? []);
        setOrderEvents(od.events ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [firebaseConfigured, actor]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/buyer/lots/${offerLotId}/offers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        priceRupeesPerUnit: offerPrice,
        unit: "quintal",
        quantity: offerQty,
        qualityTerms: offerQuality,
        pickupOrDeliveryTerms: offerPickup,
        paymentTerms: offerPayment,
        validUntil: "2026-12-20T18:00:00+05:30",
      }),
    });
    const data = (await res.json()) as {
      offer?: BuyerOffer;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to submit offer.");
      return;
    }
    setFeedback(`Submitted buyer offer ${data.offer?.id} at ₹${offerPrice}/quintal.`);
    await loadData();
  };

  const handleAcceptOffer = async (offerId: string) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/fpo/offers/${offerId}/accept`, {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
    });
    const data = (await res.json()) as {
      order?: { id: string };
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(data.error?.message ?? "Could not accept offer.");
      return;
    }
    setFeedback(
      `Offer accepted! Created Sales Order ${data.order?.id}. Go to My Orders to track weighment & settlement.`
    );
    await loadData();
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/buyer/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerOrgId: inqBuyerId,
        commodityId: inqCommodity,
        quantityQuintal: inqQty,
        message: inqMessage,
      }),
    });
    const data = (await res.json()) as {
      inquiry?: BuyerInquiry;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to send buyer inquiry.");
      return;
    }
    setFeedback(
      `Inquiry ${data.inquiry?.id} sent to ${data.inquiry?.buyerName}.`
    );
    await loadData();
  };

  const isBuyerRole = actor?.role === "buyer";
  const myProfile = useMemo(
    () => profiles.find((p) => p.orgId === actor?.buyerOrgId) ?? profiles[0],
    [profiles, actor?.buyerOrgId]
  );

  const filteredLots = useMemo(() => {
    const q = lotSearch.trim().toLowerCase();
    return lots
      .filter((l) => {
        if (lotCommFilter !== "all" && l.commodityId !== lotCommFilter) return false;
        if (lotGradeFilter !== "all" && !l.acceptedGrades.includes(lotGradeFilter)) return false;
        if (l.targetQuantity < lotMinQty) return false;
        if (
          q &&
          !l.title.toLowerCase().includes(q) &&
          !l.variety.toLowerCase().includes(q) &&
          !l.pickupArea.toLowerCase().includes(q) &&
          !l.fpoName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        lotSort === "qty_desc"
          ? b.targetQuantity - a.targetQuantity
          : a.targetQuantity - b.targetQuantity
      );
  }, [lots, lotSearch, lotCommFilter, lotGradeFilter, lotMinQty, lotSort]);

  const filteredOffers = useMemo(() => {
    if (offerFilter === "all") return offers;
    return offers.filter((o) => o.status === offerFilter);
  }, [offers, offerFilter]);

  const activeReqsCount = requirements.filter((r) => r.status === "open").length;
  const submittedOffersCount = offers.filter((o) => o.status === "submitted").length;
  const activeOrdersCount = orders.filter((o) => o.status !== "settled").length;
  const totalProcurementPaise = orders.reduce(
    (sum, o) => sum + o.acceptedPricePaise * o.acceptedQuantity,
    0
  );
  const latestActiveOrder =
    orders.find((o) => o.status !== "settled") ?? orders[0] ?? null;
  const recommendedLots = lots.slice(0, 4);
  const recentRequirements = requirements.slice(0, 4);
  const ORDER_TIMELINE_STEPS = [
    { key: "offer_accepted", label: "Accepted" },
    { key: "collection_scheduled", label: "Collection" },
    { key: "weighed", label: "Weighed" },
    { key: "dispatched", label: "Dispatched" },
    { key: "delivered", label: "Delivered" },
    { key: "settled", label: "Settled" },
  ] as const;
  const activeOrderStepIdx = latestActiveOrder
    ? Math.max(
        0,
        ORDER_TIMELINE_STEPS.findIndex((s) => s.key === latestActiveOrder.status)
      )
    : -1;
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const notificationCount = submittedOffersCount + activeOrdersCount;

  return (
    <RolePageGuard allowedRoles={["farmer", "fpo_manager", "buyer", "admin"]}>
    <div className="space-y-6">
      <section id="dashboard" className="space-y-5">
        {/* 1. Welcome Header */}
        <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-[#153F18]">
                  {isBuyerRole
                    ? `Welcome, ${actor?.displayName ?? "Buyer"}`
                    : t.nav.buyers}
                </h2>
                {myProfile && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reviewBadgeStyle(
                      myProfile.reviewStatus
                    )}`}
                  >
                    {t.reviewStatus[myProfile.reviewStatus]}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-[#4B574B]">
                {myProfile?.orgName ?? actor?.buyerApplication?.businessName ?? "B2B Procurement Account"}{" "}
                • {todayLabel} • Platform-reviewed indicates document review, not government verification.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DCE5DC] bg-[#F7FAF7] px-3 text-xs font-bold text-[#153F18]">
                <span>Notifications:</span>
                <span className="rounded-full bg-[#1B5E20] px-2 py-0.5 text-[11px] text-white tabular-nums">
                  {notificationCount}
                </span>
              </span>
              {actor?.isDemoSession && (
                <div className="flex flex-wrap gap-1.5">
                  {(["buyer", "fpo_manager", "farmer"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => void switchDemoRole(r)}
                      className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold ${
                        actor.role === r
                          ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                          : "border-[#D8D3C4] bg-white"
                      }`}
                    >
                      {t.roles[r]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 7. Three Quick Actions */}
          {(isBuyerRole || actor?.role === "admin") && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#F0ECE1] pt-4">
              <a
                href="#browse"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white transition-colors hover:bg-[#144718]"
              >
                <PackageSearch className="h-4 w-4" aria-hidden="true" />
                <span>Browse Produce</span>
              </a>
              <a
                href="#requirements"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1B5E20] bg-white px-4 text-xs font-bold text-[#153F18] transition-colors hover:bg-[#EBF3EB]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Requirement</span>
              </a>
              <Link
                href="/orders"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] transition-colors hover:bg-[#FAF8F3]"
              >
                <Truck className="h-4 w-4" aria-hidden="true" />
                <span>Track Orders</span>
              </Link>
            </div>
          )}
        </div>

        {(isBuyerRole || actor?.role === "admin") && (
          <>
            {/* 2. Four KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                  <ClipboardList className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                  <span>Active Requirements</span>
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                  {loading ? "—" : activeReqsCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                  <Tag className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                  <span>Pending Offers</span>
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                  {loading ? "—" : submittedOffersCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                  <Boxes className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                  <span>Active Orders</span>
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                  {loading ? "—" : activeOrdersCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                  <IndianRupee className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                  <span>Committed Procurement Value</span>
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                  {loading ? "—" : formatINR(totalProcurementPaise)}
                </p>
              </div>
            </div>

            {/* 3. Recommended Produce (3-4 published lots) + 4. Procurement Activity (3-5 requirements) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#153F18]">
                      Recommended Produce
                    </h3>
                    <a href="#browse" className="text-xs font-bold text-[#1B5E20] hover:underline">
                      View all →
                    </a>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {loading ? (
                      <p className="text-xs text-[#5A665A]">Loading collective lots...</p>
                    ) : recommendedLots.length === 0 ? (
                      <p className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs text-[#5A665A]">
                        No published collective lots available right now.
                      </p>
                    ) : (
                      recommendedLots.map((lot) => (
                        <div
                          key={`rec-${lot.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#153F18]">{lot.title}</p>
                            <p className="text-[#4B574B]">
                              {lot.fpoName} • {lot.targetQuantity} {lot.unit} • {lot.pickupArea}
                            </p>
                          </div>
                          <span className="rounded-full bg-white border border-[#D8D3C4] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                            {lot.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#153F18]">
                      Procurement Activity
                    </h3>
                    <a href="#requirements" className="text-xs font-bold text-[#1B5E20] hover:underline">
                      Manage requirements →
                    </a>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {loading ? (
                      <p className="text-xs text-[#5A665A]">Loading requirements...</p>
                    ) : recentRequirements.length === 0 ? (
                      <p className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs text-[#5A665A]">
                        No purchase requirements posted yet.
                      </p>
                    ) : (
                      recentRequirements.map((req) => (
                        <div
                          key={`act-req-${req.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#153F18]">
                              {req.commodityId.toUpperCase()} ({req.varietySpec}) — {req.quantityTargetQuintal} qtl
                            </p>
                            <p className="text-[#4B574B]">
                              {req.deliveryArea} • {req.deliveryWindowStart} to {req.deliveryWindowEnd}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#153F18]">
                            {req.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Order Progress (latest active order timeline) + 6. Recent Activity */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-[#153F18]">
                    Order Progress
                  </h3>
                  <Link href="/orders" className="text-xs font-bold text-[#1B5E20] hover:underline">
                    Open orders →
                  </Link>
                </div>
                {loading ? (
                  <p className="mt-3 text-xs text-[#5A665A]">Loading order timeline...</p>
                ) : !latestActiveOrder ? (
                  <p className="mt-3 rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs text-[#5A665A]">
                    No active procurement orders yet. Submit an offer on a collective lot to begin.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs">
                      <p className="font-bold text-[#153F18]">
                        {latestActiveOrder.lotTitle} ({latestActiveOrder.id})
                      </p>
                      <p className="text-[#4B574B]">
                        {latestActiveOrder.fpoName} • {latestActiveOrder.acceptedQuantity}{" "}
                        {latestActiveOrder.unit} @ {formatINR(latestActiveOrder.acceptedPricePaise)}
                      </p>
                    </div>
                    <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {ORDER_TIMELINE_STEPS.map((st, idx) => {
                        const reached = idx <= activeOrderStepIdx;
                        return (
                          <li
                            key={st.key}
                            className={`rounded-lg border px-2 py-1.5 text-center text-[10px] font-bold ${
                              reached
                                ? "border-[#1B5E20] bg-[#EBF3EB] text-[#153F18]"
                                : "border-[#E4DFD0] bg-[#FAF8F3] text-[#7A847A]"
                            }`}
                          >
                            {st.label}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-[#153F18]">
                    Recent Activity
                  </h3>
                  <a href="#offers" className="text-xs font-bold text-[#1B5E20] hover:underline">
                    View offers →
                  </a>
                </div>
                <div className="mt-3 space-y-2">
                  {loading ? (
                    <p className="text-xs text-[#5A665A]">Loading recent activity...</p>
                  ) : orderEvents.length > 0 ? (
                    orderEvents.slice(0, 4).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-2.5 text-xs"
                      >
                        <p className="font-semibold text-[#153F18]">
                          {ev.eventNote}
                        </p>
                        <p className="text-[11px] text-[#5A665A]">
                          Order {ev.salesOrderId} • {ev.toStatus} • {ev.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    ))
                  ) : offers.length > 0 ? (
                    offers.slice(0, 4).map((off) => (
                      <div
                        key={`act-off-${off.id}`}
                        className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-2.5 text-xs"
                      >
                        <p className="font-semibold text-[#153F18]">
                          Offer {off.status.toUpperCase()} on {off.lotId} ({formatINR(off.pricePerUnitPaise)}/{off.unit})
                        </p>
                        <p className="text-[11px] text-[#5A665A]">
                          {off.quantity} {off.unit} • {off.submittedAt.slice(0, 10)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl border border-[#ECE7DA] bg-[#FAF8F3] p-3 text-xs text-[#5A665A]">
                      No recent procurement events recorded yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {feedback && (
        <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900">
          {error}
        </div>
      )}

      <SignInPromptCard featureName="Buyer Marketplace & Offers" />

      {/* Browse Published FPO Collective Lots (Approved Buyers & FPO/Admin) */}
      {(isBuyerRole || actor?.role === "admin") && (
        <section id="browse" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-[#153F18]">
                <PackageSearch className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
                <span>Browse Collective Lots ({filteredLots.length})</span>
              </h3>
              <p className="text-xs text-[#4B574B]">
                Verified FPO bulk lots ready for procurement offers. Private farmer identities are never exposed.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#5A665A]" aria-hidden="true" />
              <input
                type="text"
                aria-label="Search collective lots by crop, variety, FPO, or location"
                placeholder="Search variety, FPO, or location..."
                value={lotSearch}
                onChange={(e) => setLotSearch(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] pl-9 pr-3 text-sm"
              />
            </div>
            <select
              aria-label="Filter by commodity"
              value={lotCommFilter}
              onChange={(e) => setLotCommFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="all">All Commodities</option>
              <option value="onion">Onion</option>
              <option value="soybean">Soybean</option>
              <option value="turmeric">Turmeric</option>
            </select>
            <select
              aria-label="Filter by grade"
              value={lotGradeFilter}
              onChange={(e) => setLotGradeFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="all">All Grades</option>
              <option value="Grade A">Grade A</option>
              <option value="Grade B">Grade B</option>
              <option value="FAQ">FAQ</option>
            </select>
            <select
              aria-label="Sort collective lots"
              value={lotSort}
              onChange={(e) => setLotSort(e.target.value as "qty_desc" | "qty_asc")}
              className="min-h-[42px] rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="qty_desc">Largest Quantity First</option>
              <option value="qty_asc">Smallest Quantity First</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B574B]">
            <label htmlFor="lot-min-qty" className="font-semibold">
              Min Target Qty (qtl):
            </label>
            <input
              id="lot-min-qty"
              type="number"
              min="0"
              value={lotMinQty}
              onChange={(e) => setLotMinQty(Number(e.target.value))}
              className="min-h-[36px] w-24 rounded-lg border border-[#D8D3C4] bg-[#FAF8F3] px-2 text-xs"
            />
            {(lotSearch || lotCommFilter !== "all" || lotGradeFilter !== "all" || lotMinQty > 0) && (
              <button
                type="button"
                onClick={() => {
                  setLotSearch("");
                  setLotCommFilter("all");
                  setLotGradeFilter("all");
                  setLotMinQty(0);
                }}
                className="font-bold text-[#1B5E20] underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-6 text-center text-sm text-[#4B574B]">
              Loading collective lots...
            </div>
          ) : filteredLots.length === 0 ? (
            <div className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-6 text-center text-sm text-[#4B574B]">
              No collective lots match your current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredLots.map((lot) => (
                <article
                  key={lot.id}
                  className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-[11px] font-bold text-[#153F18]">
                        {lot.fpoName}
                      </span>
                      <span className="rounded-full bg-white border border-[#D8D3C4] px-2.5 py-0.5 text-[11px] font-bold uppercase">
                        {lot.status}
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-extrabold text-[#153F18]">
                      {lot.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#4B574B]">
                      {lot.commodityId.toUpperCase()} ({lot.variety}) • Grades:{" "}
                      <strong>{lot.acceptedGrades.join(", ")}</strong>
                    </p>
                    <p className="mt-1 text-xs text-[#4B574B]">
                      Target: <strong>{lot.targetQuantity} {lot.unit}</strong> • Pickup:{" "}
                      {lot.pickupArea} • Harvest: {lot.harvestWindowStart} to{" "}
                      {lot.harvestWindowEnd}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E4DFD0] pt-3">
                    <span className="text-[11px] text-[#5A665A]">
                      Direct FPO bulk lot
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOfferLotId(lot.id);
                        setOfferQty(lot.targetQuantity);
                        document.getElementById("offer-form")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="min-h-[38px] rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
                    >
                      Submit Offer →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Buyer Directory */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {profiles.map((b) => (
          <div
            key={b.orgId}
            className="rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <Store className="h-5 w-5 text-[#1B5E20] shrink-0" aria-hidden="true" />
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reviewBadgeStyle(
                  b.reviewStatus
                )}`}
              >
                {t.reviewStatus[b.reviewStatus]}
              </span>
            </div>
            <h3 className="mt-3 text-base font-extrabold text-[#153F18]">
              {b.orgName}
            </h3>
            <p className="text-xs text-[#5A665A]">
              {b.district}, {b.state}
            </p>
            <p className="mt-2 text-xs text-[#4B574B]">{b.reviewNote}</p>
          </div>
        ))}
      </section>

      {/* Buyer Requirements */}
      <section id="requirements" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
        <h3 className="text-lg font-extrabold text-[#153F18]">
          Active Buyer Purchase Requirements ({requirements.length})
        </h3>
        <div className="mt-3 space-y-3">
          {requirements.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 flex flex-wrap justify-between gap-4"
            >
              <div>
                <p className="font-bold text-[#153F18]">
                  {req.buyerName} — {req.commodityId.toUpperCase()} ({req.varietySpec})
                </p>
                <p className="text-xs text-[#4B574B]">
                  Grades: {req.acceptedGrades.join(", ")} • Qty:{" "}
                  {req.quantityMinQuintal}–{req.quantityTargetQuintal} qtl •
                  Delivery: {req.deliveryArea} ({req.deliveryWindowStart} to{" "}
                  {req.deliveryWindowEnd})
                </p>
                <p className="mt-1 text-xs text-[#2A382A]">{req.terms}</p>
              </div>
              {req.offeredPricePerQuintalPaise && (
                <div className="text-right">
                  <span className="text-xs text-[#5A665A]">Target Rate</span>
                  <p className="text-xl font-extrabold text-[#1B5E20] tabular-nums">
                    {formatINR(req.offeredPricePerQuintalPaise)}/qtl
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Competing Offers on Collective Lots */}
      <section id="offers" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            {isBuyerRole ? `My Submitted Offers (${filteredOffers.length})` : `Buyer Offers on FPO Collective Lots (${offers.length})`}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "submitted", "accepted", "rejected", "withdrawn"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOfferFilter(st)}
                className={`min-h-[34px] rounded-full px-3 text-xs font-bold capitalize ${
                  offerFilter === st
                    ? "bg-[#1B5E20] text-white"
                    : "border border-[#D8D3C4] bg-[#FAF8F3] text-[#4B574B]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {filteredOffers.length === 0 ? (
            <p className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 text-xs text-[#4B574B]">
              No offers in this category yet.
            </p>
          ) : (
            filteredOffers.map((off) => (
            <div
              key={off.id}
              className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#153F18]">{off.buyerName}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reviewBadgeStyle(
                      off.buyerReviewStatus
                    )}`}
                  >
                    {t.reviewStatus[off.buyerReviewStatus]}
                  </span>
                  <span className="rounded-full bg-white border border-[#D8D3C4] px-2.5 py-0.5 text-[11px] font-bold">
                    {off.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-[#4B574B]">
                  Lot: <strong>{off.lotId}</strong> • Qty: {off.quantity}{" "}
                  {off.unit} • Quality: {off.qualityTerms}
                </p>
                <p className="text-xs text-[#2A382A]">
                  <strong>Logistics:</strong> {off.pickupOrDeliveryTerms} •{" "}
                  <strong>Payment:</strong> {off.paymentTerms} • Expires:{" "}
                  {off.validUntil.slice(0, 10)}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-[#1B5E20] tabular-nums">
                    {formatINR(off.pricePerUnitPaise)}
                  </p>
                  <p className="text-xs text-[#5A665A]">per {off.unit}</p>
                </div>

                {off.status === "submitted" &&
                  (actor?.role === "fpo_manager" || actor?.role === "admin") && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleAcceptOffer(off.id)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Accept Offer</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/fpo/offers/${off.id}/reject`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ reason: "Terms declined by FPO" }),
                          });
                          if (res.ok) {
                            setFeedback(`Offer ${off.id} rejected.`);
                            await loadData();
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-red-900 hover:bg-red-50"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                {off.status === "submitted" &&
                  actor?.role === "buyer" &&
                  actor.buyerOrgId === off.buyerOrgId && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/buyer/offers/${off.id}/withdraw`, {
                          method: "POST",
                        });
                        if (res.ok) {
                          setFeedback(`Offer ${off.id} withdrawn.`);
                          await loadData();
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-400 bg-white px-3 text-xs font-bold text-amber-900 hover:bg-amber-50"
                    >
                      Withdraw Offer
                    </button>
                  )}
              </div>
            </div>
          )))}
        </div>
      </section>

      {/* Direct Farmer/FPO -> Buyer Connectivity Inquiry */}
      {(actor?.role === "farmer" || actor?.role === "fpo_manager" || actor?.role === "admin") && (
        <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            Connect with a Reviewed Buyer
          </h3>
          <p className="mt-1 text-xs text-[#4B574B]">
            Send a direct availability inquiry to a platform-reviewed buyer without sharing precise GPS coordinates.
          </p>
          <form
            onSubmit={handleSendInquiry}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4"
          >
            <div>
              <label htmlFor="inq-buyer" className="block text-xs font-semibold">
                Buyer Organization
              </label>
              <select
                id="inq-buyer"
                value={inqBuyerId}
                onChange={(e) => setInqBuyerId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                {profiles.map((p) => (
                  <option key={p.orgId} value={p.orgId}>
                    {p.orgName} ({t.reviewStatus[p.reviewStatus]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inq-comm" className="block text-xs font-semibold">
                {t.forms.commodity}
              </label>
              <select
                id="inq-comm"
                value={inqCommodity}
                onChange={(e) => setInqCommodity(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="onion">Onion</option>
                <option value="soybean">Soybean</option>
                <option value="turmeric">Turmeric</option>
              </select>
            </div>
            <div>
              <label htmlFor="inq-qty" className="block text-xs font-semibold">
                {t.forms.quantity} (qtl)
              </label>
              <input
                id="inq-qty"
                type="number"
                min="1"
                required
                value={inqQty}
                onChange={(e) => setInqQty(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="inq-msg" className="block text-xs font-semibold">
                Message (Voice Typing)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="inq-msg"
                  type="text"
                  required
                  value={inqMessage}
                  onChange={(e) => setInqMessage(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
                <VoiceMicButton
                  ariaLabel="Dictate message to buyer"
                  onTranscript={(txt) => setInqMessage(txt)}
                />
              </div>
            </div>
            <div className="sm:col-span-4 flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#1B5E20] px-5 text-sm font-bold text-white hover:bg-[#144718]"
              >
                Send Buyer Connection Inquiry
              </button>
            </div>
          </form>

          {inquiries.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[#ECE7DA] pt-3">
              <p className="text-xs font-bold text-[#153F18]">
                Sent Inquiries ({inquiries.length})
              </p>
              {inquiries.map((iq) => (
                <div
                  key={iq.id}
                  className="rounded-xl bg-[#FAF8F3] p-3 text-xs flex justify-between"
                >
                  <span>
                    <strong>{iq.buyerName}</strong> — {iq.quantityQuintal} qtl{" "}
                    {iq.commodityId}: {iq.message}
                  </span>
                  <span className="font-bold text-[#1B5E20]">
                    {iq.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Buyer Offer Submission Form (visible for Buyer/Admin role) */}
      {(actor?.role === "buyer" || actor?.role === "admin") && (
        <section id="offer-form" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            Submit Offer on Collective Lot
          </h3>
          <form
            onSubmit={handleSubmitOffer}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div>
              <label htmlFor="off-lot" className="block text-xs font-semibold">
                Target Collective Lot
              </label>
              <select
                id="off-lot"
                value={offerLotId}
                onChange={(e) => setOfferLotId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                {lots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="off-price" className="block text-xs font-semibold">
                Offer Price (₹ / quintal)
              </label>
              <input
                id="off-price"
                type="number"
                min="100"
                required
                value={offerPrice}
                onChange={(e) => setOfferPrice(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="off-qty" className="block text-xs font-semibold">
                Quantity (quintal)
              </label>
              <input
                id="off-qty"
                type="number"
                min="1"
                required
                value={offerQty}
                onChange={(e) => setOfferQty(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="off-qual" className="block text-xs font-semibold">
                Quality Terms
              </label>
              <input
                id="off-qual"
                type="text"
                required
                value={offerQuality}
                onChange={(e) => setOfferQuality(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="off-pick" className="block text-xs font-semibold">
                Pickup / Delivery Terms
              </label>
              <input
                id="off-pick"
                type="text"
                required
                value={offerPickup}
                onChange={(e) => setOfferPickup(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="off-pay" className="block text-xs font-semibold">
                Payment Terms
              </label>
              <input
                id="off-pay"
                type="text"
                required
                value={offerPayment}
                onChange={(e) => setOfferPayment(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-3 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs text-amber-900">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                <span>Offers cannot exceed expiry and require FPO acceptance.</span>
              </p>
              <button
                type="submit"
                className="min-h-[46px] rounded-xl bg-[#1B5E20] px-6 text-sm font-bold text-white hover:bg-[#144718]"
              >
                Submit Buyer Offer
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Approved Buyer: Publish Purchase Requirement */}
      {(actor?.role === "buyer" || actor?.role === "admin") && (
        <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            Publish Purchase Requirement
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              setFeedback(null);
              const res = await fetch("/api/buyer/marketplace", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  commodityId: reqCommodity,
                  varietySpec: reqVariety,
                  acceptedGrades: [reqGrade],
                  quantityMinQuintal: Math.max(10, Math.round(reqQty * 0.5)),
                  quantityTargetQuintal: reqQty,
                  deliveryArea: reqArea,
                  deliveryWindowStart: reqWinStart,
                  deliveryWindowEnd: reqWinEnd,
                  offeredPriceRupeesPerQuintal: reqPrice,
                  terms: reqTerms,
                  expiresAt: "2026-12-30T23:59:59Z",
                }),
              });
              const data = (await res.json()) as { error?: { message?: string } };
              if (!res.ok) {
                setError(data.error?.message ?? "Failed to publish requirement.");
                return;
              }
              setFeedback("Purchase requirement published.");
              await loadData();
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end"
          >
            <div>
              <label htmlFor="req-comm" className="block text-xs font-semibold">
                Commodity
              </label>
              <select
                id="req-comm"
                value={reqCommodity}
                onChange={(e) => setReqCommodity(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="onion">Onion</option>
                <option value="soybean">Soybean</option>
                <option value="turmeric">Turmeric</option>
              </select>
            </div>
            <div>
              <label htmlFor="req-var" className="block text-xs font-semibold">
                Variety
              </label>
              <input
                id="req-var"
                type="text"
                required
                value={reqVariety}
                onChange={(e) => setReqVariety(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-grade" className="block text-xs font-semibold">
                Required Grade
              </label>
              <select
                id="req-grade"
                value={reqGrade}
                onChange={(e) => setReqGrade(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="FAQ">FAQ</option>
              </select>
            </div>
            <div>
              <label htmlFor="req-qty" className="block text-xs font-semibold">
                Target Qty (qtl)
              </label>
              <input
                id="req-qty"
                type="number"
                min="1"
                required
                value={reqQty}
                onChange={(e) => setReqQty(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-price" className="block text-xs font-semibold">
                Target Rate (₹/qtl)
              </label>
              <input
                id="req-price"
                type="number"
                min="100"
                required
                value={reqPrice}
                onChange={(e) => setReqPrice(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-area" className="block text-xs font-semibold">
                Delivery Location
              </label>
              <input
                id="req-area"
                type="text"
                required
                value={reqArea}
                onChange={(e) => setReqArea(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-start" className="block text-xs font-semibold">
                Delivery From
              </label>
              <input
                id="req-start"
                type="date"
                required
                value={reqWinStart}
                onChange={(e) => setReqWinStart(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="req-end" className="block text-xs font-semibold">
                Delivery To
              </label>
              <input
                id="req-end"
                type="date"
                required
                value={reqWinEnd}
                onChange={(e) => setReqWinEnd(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="req-terms" className="block text-xs font-semibold">
                Quality, Packaging &amp; Payment Terms
              </label>
              <input
                id="req-terms"
                type="text"
                required
                value={reqTerms}
                onChange={(e) => setReqTerms(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
            >
              Post Requirement
            </button>
          </form>
        </section>
      )}

      {/* Approved Buyer: Update Own Business Profile (reviewStatus remains admin-controlled) */}
      {actor?.role === "buyer" && actor.buyerOrgId && (
        <section id="profile" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-[#153F18]">
              <Building2 className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
              <span>My Buyer Business Profile</span>
            </h3>
            {myProfile && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reviewBadgeStyle(
                  myProfile.reviewStatus
                )}`}
              >
                {t.reviewStatus[myProfile.reviewStatus]}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#4B574B]">
            Update your organization details. Platform review status remains controlled by reviewers.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              setFeedback(null);
              const formData = new FormData(e.currentTarget);
              const lic = String(formData.get("licenseReference") || "").trim();
              const res = await fetch("/api/buyer/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orgName: String(formData.get("orgName") || actor.displayName),
                  district: String(formData.get("district") || "Mumbai"),
                  state: String(formData.get("state") || "Maharashtra"),
                  businessType: String(formData.get("businessType") || "wholesaler"),
                  ...(lic ? { licenseReference: lic } : {}),
                }),
              });
              const data = (await res.json()) as { error?: { message?: string } };
              if (!res.ok) {
                setError(data.error?.message ?? "Failed to update business profile.");
                return;
              }
              setFeedback("Buyer business profile updated.");
              await loadData();
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
          >
            <div>
              <label htmlFor="bp-org" className="block text-xs font-semibold">
                Business Name
              </label>
              <input
                id="bp-org"
                name="orgName"
                type="text"
                defaultValue={myProfile?.orgName ?? actor.displayName}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bp-dist" className="block text-xs font-semibold">
                District
              </label>
              <input
                id="bp-dist"
                name="district"
                type="text"
                defaultValue={myProfile?.district ?? actor.district ?? "Mumbai"}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bp-type" className="block text-xs font-semibold">
                Business Type
              </label>
              <select
                id="bp-type"
                name="businessType"
                defaultValue={myProfile?.businessType ?? "wholesaler"}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="wholesaler">Wholesaler</option>
                <option value="processor">Processor</option>
                <option value="retailer">Retailer</option>
                <option value="exporter">Exporter</option>
                <option value="institutional">Institutional</option>
              </select>
            </div>
            <div>
              <label htmlFor="bp-lic" className="block text-xs font-semibold">
                GST / APMC License
              </label>
              <input
                id="bp-lic"
                name="licenseReference"
                type="text"
                placeholder="e.g. 27AAACM1234F1Z5"
                defaultValue={myProfile?.licenseReference ?? ""}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
            >
              Save Business Info
            </button>
          </form>
        </section>
      )}
    </div>
    </RolePageGuard>
  );
}
