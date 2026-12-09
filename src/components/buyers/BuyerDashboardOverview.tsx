"use client";

import React from "react";
import Link from "next/link";
import {
  Boxes,
  ClipboardList,
  IndianRupee,
  PackageSearch,
  Plus,
  Tag,
  Truck,
} from "lucide-react";
import { formatINR } from "@/domain/money";
import type {
  BuyerOffer,
  BuyerProfile,
  BuyerRequirement,
  BuyerReviewStatus,
  CollectiveLot,
  OrderEvent,
  SalesOrder,
  UserRole,
} from "@/domain/types";

import type { UIStrings } from "@/lib/i18n/translations";

interface BuyerDashboardOverviewProps {
  isBuyerRole: boolean;
  actorRole?: UserRole;
  displayName?: string;
  businessNameFallback?: string;
  isDemoSession?: boolean;
  switchDemoRole: (role: "buyer" | "fpo_manager" | "farmer") => Promise<void>;
  myProfile?: BuyerProfile;
  reviewBadgeStyle: (status: BuyerReviewStatus) => string;
  reviewStatusLabels: Record<BuyerReviewStatus, string>;
  roleLabels: Record<"buyer" | "fpo_manager" | "farmer", string>;
  buyerDash: UIStrings["buyerDash"];
  pageTitleFallback: string;
  loading: boolean;
  requirements: BuyerRequirement[];
  offers: BuyerOffer[];
  orders: SalesOrder[];
  orderEvents: OrderEvent[];
  lots: CollectiveLot[];
}

const ORDER_TIMELINE_STEPS = [
  { key: "offer_accepted", label: "Accepted" },
  { key: "collection_scheduled", label: "Collection" },
  { key: "weighed", label: "Weighed" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "settled", label: "Settled" },
] as const;

export function BuyerDashboardOverview({
  isBuyerRole,
  actorRole,
  displayName,
  businessNameFallback,
  isDemoSession,
  switchDemoRole,
  myProfile,
  reviewBadgeStyle,
  reviewStatusLabels,
  roleLabels,
  buyerDash,
  pageTitleFallback,
  loading,
  requirements,
  offers,
  orders,
  orderEvents,
  lots,
}: BuyerDashboardOverviewProps) {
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
    <section id="dashboard" className="space-y-5">
      {/* 1. Welcome Header */}
      <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold text-[#153F18]">
                {isBuyerRole
                  ? `${buyerDash.welcomePrefix}, ${displayName ?? "Buyer"}`
                  : pageTitleFallback}
              </h2>
              {myProfile && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reviewBadgeStyle(
                    myProfile.reviewStatus
                  )}`}
                >
                  {reviewStatusLabels[myProfile.reviewStatus]}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#4B574B]">
              {myProfile?.orgName ?? businessNameFallback ?? "B2B Procurement Account"} •{" "}
              {todayLabel} • Platform-reviewed indicates document review, not government
              verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DCE5DC] bg-[#F7FAF7] px-3 text-xs font-bold text-[#153F18]">
              <span>{buyerDash.notificationsLabel}:</span>
              <span className="rounded-full bg-[#1B5E20] px-2 py-0.5 text-[11px] text-white tabular-nums">
                {notificationCount}
              </span>
            </span>
            {isDemoSession && (
              <div className="flex flex-wrap gap-1.5">
                {(["buyer", "fpo_manager", "farmer"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => void switchDemoRole(r)}
                    className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold ${
                      actorRole === r
                        ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                        : "border-[#D8D3C4] bg-white"
                    }`}
                  >
                    {roleLabels[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 7. Three Quick Actions */}
        {(isBuyerRole || actorRole === "admin") && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#F0ECE1] pt-4">
            <a
              href="#browse"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white transition-colors hover:bg-[#144718]"
            >
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              <span>{buyerDash.browseProduceBtn}</span>
            </a>
            <a
              href="#requirements"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1B5E20] bg-white px-4 text-xs font-bold text-[#153F18] transition-colors hover:bg-[#EBF3EB]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{buyerDash.createRequirementBtn}</span>
            </a>
            <Link
              href="/orders"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] transition-colors hover:bg-[#FAF8F3]"
            >
              <Truck className="h-4 w-4" aria-hidden="true" />
              <span>{buyerDash.trackOrdersBtn}</span>
            </Link>
          </div>
        )}
      </div>

      {(isBuyerRole || actorRole === "admin") && (
        <>
          {/* 2. Four KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                <ClipboardList className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span>{buyerDash.activeReqsKpi}</span>
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                {loading ? "—" : activeReqsCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                <Tag className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span>{buyerDash.pendingOffersKpi}</span>
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                {loading ? "—" : submittedOffersCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                <Boxes className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span>{buyerDash.activeOrdersKpi}</span>
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                {loading ? "—" : activeOrdersCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
                <IndianRupee className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span>{buyerDash.committedValueKpi}</span>
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
                {loading ? "—" : formatINR(totalProcurementPaise)}
              </p>
            </div>
          </div>

          {/* 3. Recommended Produce + 4. Procurement Activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-[#153F18]">
                    {buyerDash.recommendedProduce}
                  </h3>
                  <a href="#browse" className="text-xs font-bold text-[#1B5E20] hover:underline">
                    {buyerDash.viewAll}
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
                    {buyerDash.procurementActivity}
                  </h3>
                  <a href="#requirements" className="text-xs font-bold text-[#1B5E20] hover:underline">
                    {buyerDash.manageReqs}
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

          {/* 5. Order Progress + 6. Recent Activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#153F18]">
                  {buyerDash.orderProgress}
                </h3>
                <Link href="/orders" className="text-xs font-bold text-[#1B5E20] hover:underline">
                  {buyerDash.openOrders}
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
                  {buyerDash.recentActivity}
                </h3>
                <a href="#offers" className="text-xs font-bold text-[#1B5E20] hover:underline">
                  {buyerDash.viewOffers}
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
                      <p className="font-semibold text-[#153F18]">{ev.eventNote}</p>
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
                        Offer {off.status.toUpperCase()} on {off.lotId} (
                        {formatINR(off.pricePerUnitPaise)}/{off.unit})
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
  );
}
