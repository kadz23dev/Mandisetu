"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Wheat,
} from "lucide-react";
import { formatINR } from "@/domain/money";
import type {
  BuyerOffer,
  CollectiveLot,
  LotReadinessSummary,
  NetbackResult,
  SalesOrder,
  SettlementEntry,
} from "@/domain/types";
import { SpeakAloudButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";

interface DashboardProps {
  rankedOptions: NetbackResult[];
  featuredLot: CollectiveLot | null;
  featuredReadiness: LotReadinessSummary | null;
  recentOrder: SalesOrder | null;
  recentSettlement: SettlementEntry | null;
  pledgedStockQuintal: number;
  activeLotsCount: number;
  allLots: Array<{ lot: CollectiveLot; readiness: LotReadinessSummary }>;
  buyerOffers: BuyerOffer[];
  buyerRequirementsCount: number;
  pendingPledgesCount: number;
  aiSummaryTextByLocale: Record<string, string>;
}

export function DashboardClient({
  rankedOptions,
  featuredLot,
  featuredReadiness,
  recentOrder,
  recentSettlement,
  pledgedStockQuintal,
  activeLotsCount,
  allLots,
  buyerOffers,
  buyerRequirementsCount,
  pendingPledgesCount,
  aiSummaryTextByLocale,
}: DashboardProps) {
  const { locale, t, actor } = useAppContext();

  const bestOption = rankedOptions[0];
  const aiSummary =
    aiSummaryTextByLocale[locale] ?? aiSummaryTextByLocale.en ?? "";

  if (actor?.role === "fpo_manager") {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-[#144718] via-[#1B5E20] to-[#2B6B2E] p-6 sm:p-7 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#FDE68A]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FPO Manager Coordinator Workspace</span>
          </span>
          <h2 className="mt-3 text-2xl font-extrabold">
            Combine Compatible Produce &amp; Negotiate Bulk Offers
          </h2>
          <p className="mt-1 text-sm text-emerald-100">
            Review farmer pledges, pool compatible grades without blending
            incompatible produce, accept buyer offers, and reconcile farmer-wise
            payouts.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Active Collective Lots</p>
              <p className="mt-1 text-2xl font-extrabold">{activeLotsCount}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Pending Pledges</p>
              <p className="mt-1 text-2xl font-extrabold">{pendingPledgesCount}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Buyer Offers</p>
              <p className="mt-1 text-2xl font-extrabold">{buyerOffers.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Featured Lot Progress</p>
              <p className="mt-1 text-2xl font-extrabold">
                {featuredReadiness?.readinessPercent ?? 0}%
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/fpo"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#153F18] hover:bg-emerald-50"
            >
              <span>Manage Lots &amp; Pledges</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/buyers"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
            >
              <span>Review Buyer Offers</span>
            </Link>
            <Link
              href="/orders"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
            >
              <span>Weighment &amp; Payouts</span>
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-lg font-extrabold text-[#153F18]">
              Collective Lot Readiness ({allLots.length})
            </h3>
            {allLots.map(({ lot, readiness }) => (
              <div
                key={lot.id}
                className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4"
              >
                <div className="flex justify-between gap-2 text-sm font-bold text-[#153F18]">
                  <span>{lot.title}</span>
                  <span>
                    {readiness.pooledQuantityQuintal} /{" "}
                    {readiness.targetQuantityQuintal} qtl
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4B574B]">
                  Shortfall: {readiness.shortfallQuintal} qtl • Excluded
                  incompatible: {readiness.excludedPledges.length}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-lg font-extrabold text-[#153F18]">
              Competing Buyer Offers ({buyerOffers.length})
            </h3>
            {buyerOffers.map((off) => (
              <div
                key={off.id}
                className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#153F18]">
                    {off.buyerName}
                  </p>
                  <p className="text-xs text-[#4B574B]">
                    {off.pickupOrDeliveryTerms}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-[#1B5E20]">
                    {formatINR(off.pricePerUnitPaise)}/{off.unit}
                  </p>
                  <span className="text-[11px] font-bold text-[#4B574B]">
                    {off.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  }

  if (actor?.role === "buyer") {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-[#144718] via-[#1B5E20] to-[#2B6B2E] p-6 sm:p-7 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#FDE68A]">
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Buyer Procurement Workspace</span>
          </span>
          <h2 className="mt-3 text-2xl font-extrabold">
            Source Graded Collective Lots at Transparent Terms
          </h2>
          <p className="mt-1 text-sm text-emerald-100">
            Post purchase requirements, browse ready FPO bulk lots, submit
            offers, and track accepted deliveries.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Eligible FPO Lots</p>
              <p className="mt-1 text-2xl font-extrabold">{allLots.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Open Requirements</p>
              <p className="mt-1 text-2xl font-extrabold">
                {buyerRequirementsCount}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-xs text-emerald-100">Submitted Offers</p>
              <p className="mt-1 text-2xl font-extrabold">
                {buyerOffers.length}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/buyers"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#153F18] hover:bg-emerald-50"
            >
              <span>Submit Offer &amp; Requirements</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/orders"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
            >
              <span>Track Accepted Orders</span>
            </Link>
          </div>
        </section>

        <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            Eligible FPO Collective Lots ({allLots.length})
          </h3>
          {allLots.map(({ lot, readiness }) => (
            <div
              key={lot.id}
              className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-[#153F18]">{lot.title}</p>
                <p className="text-xs text-[#4B574B]">
                  {lot.variety} • Grades: {lot.acceptedGrades.join(", ")} •{" "}
                  {lot.pickupArea}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-extrabold text-[#1B5E20]">
                  {readiness.pooledQuantityQuintal} qtl pooled
                </span>
                <Link
                  href="/buyers"
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white"
                >
                  Place Bid →
                </Link>
              </div>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Guided 4-Step Farmer Journey for varied digital literacy */}
      <nav
        aria-label="Guided Selling Steps"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {[
          { step: "1", href: "/markets", label: t.nav.markets },
          { step: "2", href: "/netback", label: t.nav.netback },
          { step: "3", href: "/fpo", label: t.nav.fpo },
          { step: "4", href: "/orders", label: t.nav.orders },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-[44px] items-center gap-2.5 rounded-2xl border border-[#DCE5DC] bg-white px-3.5 py-2 text-xs font-bold text-[#153F18] shadow-xs hover:bg-[#EBF3EB] transition-colors"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B5E20] text-[11px] font-extrabold text-white">
              {item.step}
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Row 1: Hero Recommendation Card + AI Krishi Advisor Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="hero-rec-title"
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#144718] via-[#1B5E20] to-[#2B6B2E] p-6 sm:p-7 text-white shadow-md lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 -bottom-4 opacity-20 sm:opacity-30"
          >
            <svg viewBox="0 0 220 200" className="h-48 w-52">
              <circle cx="140" cy="120" r="56" fill="#9D2B4B" />
              <ellipse cx="140" cy="120" rx="44" ry="54" fill="#B83B5E" />
              <path
                d="M140 64 C135 42, 145 24, 152 14 M140 64 C148 45, 160 32, 168 26"
                stroke="#A5D6A7"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="82" cy="148" r="38" fill="#8A2441" />
              <ellipse cx="82" cy="148" rx="30" ry="36" fill="#AA3253" />
            </svg>
          </div>

          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#FDE68A] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.hero.aiTag}</span>
            </span>

            <h2
              id="hero-rec-title"
              className="mt-4 text-xl sm:text-2xl font-extrabold leading-snug"
            >
              {t.hero.headlinePrefix}
            </h2>

            <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
              <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                <div>
                  <p className="text-xs font-medium text-emerald-100">
                    {t.hero.netRateLabel}
                  </p>
                  <p className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight">
                    {bestOption
                      ? formatINR(bestOption.estimatedNetPerQuintalPaise)
                      : "₹2,420"}
                    <span className="ml-1 text-sm font-semibold text-emerald-100">
                      {t.hero.perQuintal}
                    </span>
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-900/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                    <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    <span>Netback #1 (Estimate)</span>
                  </span>
                </div>

                <div className="border-l border-white/25 pl-6">
                  <p className="text-xs font-medium text-emerald-100">
                    {t.hero.totalNetLabel}
                  </p>
                  <p className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight">
                    {bestOption
                      ? formatINR(bestOption.estimatedNetPaise)
                      : "₹29,040"}
                  </p>
                  <p className="mt-1 text-xs text-emerald-100">
                    {t.hero.onQuantity}
                  </p>
                </div>
              </div>

              <Link
                href="/netback"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#153F18] shadow-sm hover:bg-emerald-50 transition-colors"
              >
                <span>{t.hero.viewDetails}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="ai-advisor-card-title"
          className="flex flex-col justify-between rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF3EB] text-[#1B5E20]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2
                  id="ai-advisor-card-title"
                  className="text-lg font-extrabold text-[#153F18]"
                >
                  {t.advisorCard.title}
                </h2>
              </div>
              <SpeakAloudButton text={aiSummary} />
            </div>

            <div className="mt-4 rounded-2xl border border-[#E5EAE5] bg-[#F7FAF7] p-4 text-sm leading-relaxed text-[#223022]">
              {aiSummary}
            </div>
            <p className="mt-2 text-[11px] text-[#4B574B]">
              {t.banners.estimateDisclaimer}
            </p>
          </div>

          <Link
            href="/advisor"
            className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4DFD4] bg-[#EBF3EB] px-4 text-sm font-bold text-[#153F18] hover:bg-[#DCECD9]"
          >
            <span>{t.advisorCard.viewDetailed}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {/* Row 2: Market Comparison Table + Collective Selling (FPO) Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="market-compare-title"
          className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
              <h2
                id="market-compare-title"
                className="text-lg font-extrabold text-[#153F18]"
              >
                {t.marketTable.title}
              </h2>
            </div>
            <Link
              href="/markets"
              className="inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#1B5E20] hover:underline"
            >
              <span>{t.marketTable.viewAll}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">
                {t.marketTable.title} — ranked by estimated net rate after costs
              </caption>
              <thead>
                <tr className="border-b border-[#ECE7DA] text-xs font-semibold text-[#4B574B]">
                  <th scope="col" className="py-3 pr-3">
                    {t.marketTable.market}
                  </th>
                  <th scope="col" className="py-3 px-3 text-right">
                    {t.marketTable.marketRate}
                  </th>
                  <th scope="col" className="py-3 px-3 text-right">
                    {t.marketTable.estCost}
                  </th>
                  <th scope="col" className="py-3 pl-3 text-right">
                    <span className="inline-flex items-center gap-1">
                      {t.marketTable.netRate}
                      <Info className="h-3.5 w-3.5 text-[#4B574B]" aria-hidden="true" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE2] text-sm">
                {rankedOptions.slice(0, 4).map((opt) => {
                  const isBest = opt.rank === 1;
                  const perQtlCost = Math.round(
                    opt.totalCostsPaise / opt.normalizedQuantityQuintal
                  );
                  return (
                    <tr
                      key={opt.optionId}
                      className={isBest ? "bg-[#EDF6ED]" : "hover:bg-[#FAF8F3]"}
                    >
                      <td className="py-3.5 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {isBest && (
                            <CheckCircle2
                              className="h-4 w-4 text-[#1B5E20] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="font-bold text-[#182218]">
                            {opt.district}
                          </span>
                          {isBest && (
                            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                              ★ {t.marketTable.bestOption}
                            </span>
                          )}
                        </div>
                        <span className="block text-[11px] text-[#4B574B]">
                          {opt.marketName} • {opt.observedOn}
                          {opt.isDemo ? " (DEMO)" : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(opt.headlinePricePerQuintalPaise)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[#6B5A3E] tabular-nums">
                        −{formatINR(perQtlCost)}
                      </td>
                      <td
                        className={`py-3.5 pl-3 text-right font-extrabold tabular-nums ${
                          isBest ? "text-[#1B5E20]" : "text-[#182218]"
                        }`}
                      >
                        {formatINR(opt.estimatedNetPerQuintalPaise)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="fpo-card-title"
          className="flex flex-col justify-between rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
                <h2
                  id="fpo-card-title"
                  className="text-lg font-extrabold text-[#153F18]"
                >
                  {t.fpoCard.title}
                </h2>
              </div>
              <Link
                href="/fpo"
                className="inline-flex min-h-[40px] items-center gap-1 text-sm font-bold text-[#1B5E20] hover:underline"
              >
                <span>{t.fpoCard.lotDetails}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {featuredLot && featuredReadiness && (
              <div className="mt-4 rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#153F18]">
                      {featuredLot.title}
                    </p>
                    <p className="text-xs text-[#4B574B]">
                      {featuredLot.acceptedGrades.join(", ")} • {featuredLot.variety}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-[#153F18] tabular-nums">
                    {featuredReadiness.pooledQuantityQuintal} /{" "}
                    {featuredReadiness.targetQuantityQuintal} qtl
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={featuredReadiness.readinessPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Collective lot readiness progress"
                  className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-[#DCE4DC]"
                >
                  <div
                    className="h-full rounded-full bg-[#2E7D32] transition-all"
                    style={{ width: `${featuredReadiness.readinessPercent}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B574B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#1B5E20]" aria-hidden="true" />
                    <span>
                      {featuredReadiness.participantCount} farmers allocated (
                      {featuredReadiness.shortfallQuintal} qtl shortfall)
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                    <span>{featuredLot.harvestWindowEnd}</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/fpo"
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#1B5E20] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#144718]"
          >
            {t.fpoCard.joinLot}
          </Link>
        </section>
      </div>

      {/* Row 3: Quick KPI Stats + Recent Transactions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <div className="rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#4B574B]">
              {t.stats.todaysPrice}
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {bestOption
                ? formatINR(bestOption.headlinePricePerQuintalPaise)
                : "₹2,620"}
            </p>
            <p className="mt-1 text-xs text-[#4B574B]">
              {bestOption?.marketName ?? "Pune Market Yard"}
            </p>
          </div>

          <div className="rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4B574B]">
              <Wheat className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>{t.stats.myStock}</span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {pledgedStockQuintal} qtl
            </p>
            <p className="mt-1 text-xs text-[#4B574B]">Onion • Grade A</p>
          </div>

          <div className="rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#4B574B]">
              {t.stats.activeLots}
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {activeLotsCount}
            </p>
            <p className="mt-1 text-xs text-[#4B574B]">Sahyadri FPO</p>
          </div>
        </div>

        <section
          aria-labelledby="recent-tx-title"
          className="rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck
                className="h-5 w-5 text-[#1B5E20]"
                aria-hidden="true"
              />
              <h2
                id="recent-tx-title"
                className="text-base font-extrabold text-[#153F18]"
              >
                {t.stats.recentTransactions}
              </h2>
            </div>
            <Link
              href="/orders"
              className="text-sm font-bold text-[#1B5E20] hover:underline"
            >
              {t.stats.viewAllTx} →
            </Link>
          </div>

          {recentOrder ? (
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-3.5">
              <div>
                <p className="text-sm font-bold text-[#182218]">
                  {recentOrder.lotTitle}
                </p>
                <p className="text-xs text-[#4B574B]">
                  {recentOrder.acceptedQuantity} {recentOrder.unit} •{" "}
                  {t.orderStatus[recentOrder.status]}
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-extrabold text-[#1B5E20] tabular-nums">
                  {recentSettlement
                    ? formatINR(recentSettlement.netPayablePaise)
                    : formatINR(recentOrder.acceptedPricePaise)}
                </p>
                <p className="text-[11px] text-[#4B574B]">
                  {recentOrder.updatedAt.slice(0, 10)}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[#4B574B]">No orders yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
