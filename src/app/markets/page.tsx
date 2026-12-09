"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, RefreshCw, Search } from "lucide-react";
import { formatINR } from "@/domain/money";
import type { Commodity } from "@/domain/types";
import type { MarketPriceWithFreshness } from "@/lib/market-data/adapter";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function MarketsPage() {
  const { t, locale } = useAppContext();
  const [records, setRecords] = useState<MarketPriceWithFreshness[]>([]);
  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [commodityFilter, setCommodityFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [previewQty, setPreviewQty] = useState(12);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (commodityFilter) params.set("commodityId", commodityFilter);
      if (gradeFilter) params.set("grade", gradeFilter);
      if (districtFilter) params.set("district", districtFilter);
      const res = await fetch(`/api/markets/prices?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load market records.");
      const data = (await res.json()) as {
        records: MarketPriceWithFreshness[];
        commodities: Commodity[];
        notice: string;
      };
      setRecords(data.records);
      setCommodities(data.commodities);
      setNotice(data.notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading prices.");
    } finally {
      setLoading(false);
    }
  }, [commodityFilter, gradeFilter, districtFilter]);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  const commodityDisplay = (c: Commodity) =>
    locale === "mr" ? c.nameMr : locale === "hi" ? c.nameHi : c.nameEn;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#153F18]">
            {t.nav.markets}
          </h2>
          <p className="mt-1 text-sm text-[#4B574B]">{notice}</p>
        </div>
        <button
          type="button"
          onClick={() => void loadPrices()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-4 text-sm font-semibold text-[#153F18] hover:bg-[#EBF3EB]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters by Commodity, Grade, Quantity & Location (Voice Typing Supported) */}
      <div className="grid grid-cols-1 gap-4 rounded-3xl border border-[#E4DFD0] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="mkt-commodity"
            className="block text-sm font-semibold text-[#2A382A]"
          >
            {t.forms.commodity}
          </label>
          <select
            id="mkt-commodity"
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
          >
            <option value="">All Commodities</option>
            {commodities.map((c) => (
              <option key={c.id} value={c.id}>
                {commodityDisplay(c)} ({c.nameEn})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="mkt-grade"
            className="block text-sm font-semibold text-[#2A382A]"
          >
            {t.forms.grade}
          </label>
          <select
            id="mkt-grade"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
          >
            <option value="">All Grades</option>
            <option value="Grade A">Grade A</option>
            <option value="Grade B">Grade B</option>
            <option value="FAQ">FAQ</option>
            <option value="Finger A">Finger A</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="mkt-qty"
            className="block text-sm font-semibold text-[#2A382A]"
          >
            {t.forms.quantity} (quintal)
          </label>
          <input
            id="mkt-qty"
            type="number"
            min="1"
            max="5000"
            value={previewQty}
            onChange={(e) => setPreviewQty(Math.max(1, Number(e.target.value)))}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="mkt-district"
            className="block text-sm font-semibold text-[#2A382A]"
          >
            District / Market Search
          </label>
          <div className="mt-1 flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#4B574B]"
                aria-hidden="true"
              />
              <input
                id="mkt-district"
                type="text"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                placeholder="Pune, Nashik..."
                className="min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] pl-9 pr-3 text-sm"
              />
            </div>
            <VoiceMicButton
              ariaLabel="Voice search district"
              onTranscript={(spoken) => setDistrictFilter(spoken)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-3xl border border-[#E4DFD0] bg-white p-8 text-center text-sm text-[#4B574B]"
        >
          {t.forms.loading}
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-3xl border border-[#E4DFD0] bg-white p-8 text-center text-sm text-[#4B574B]">
          No market price records match your current filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[#E4DFD0] bg-white shadow-sm">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">
              Commodity market reference prices with source, grade, unit, and observation date
            </caption>
            <thead>
              <tr className="border-b border-[#ECE7DA] bg-[#FAF8F3] text-xs font-bold text-[#4B574B]">
                <th scope="col" className="p-4">Market &amp; District</th>
                <th scope="col" className="p-4">{t.forms.commodity}</th>
                <th scope="col" className="p-4">Variety / Grade</th>
                <th scope="col" className="p-4 text-right">Min–Max (₹)</th>
                <th scope="col" className="p-4 text-right">Modal Rate</th>
                <th scope="col" className="p-4 text-right">Est. Gross ({previewQty} qtl)</th>
                <th scope="col" className="p-4">Source &amp; Freshness</th>
                <th scope="col" className="p-4 text-right">Net Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE2] text-sm">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAF8F3]">
                  <td className="p-4">
                    <p className="font-bold text-[#153F18]">{r.marketName}</p>
                    <p className="text-xs text-[#4B574B]">
                      {r.district}, {r.state}
                    </p>
                  </td>
                  <td className="p-4 font-semibold">{r.commodityName}</td>
                  <td className="p-4 text-xs text-[#4B574B]">
                    {r.variety ?? "—"} • {r.grade ?? "FAQ"}
                  </td>
                  <td className="p-4 text-right tabular-nums text-xs text-[#4B574B]">
                    {formatINR(r.minPricePaise)} – {formatINR(r.maxPricePaise)}
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-base font-extrabold text-[#1B5E20] tabular-nums">
                      {formatINR(r.modalPricePaise)}
                    </span>
                    <span className="block text-[11px] text-[#4B574B]">
                      per {r.unit} ({r.currency})
                    </span>
                  </td>
                  <td className="p-4 text-right font-bold tabular-nums text-[#182218]">
                    {formatINR(r.modalPricePaise * previewQty)}
                    <span className="block text-[11px] font-normal text-[#4B574B]">
                      before costs
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        r.isDemo
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {r.isDemo ? "DEMO SYNTHETIC" : r.provider}
                    </span>
                    <span className="mt-1 block text-[11px] text-[#4B574B]">
                      Observed: {r.observedOn} • {r.freshness.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/netback?commodity=${encodeURIComponent(r.commodityId)}&qty=${previewQty}`}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#EBF3EB] px-3 text-xs font-bold text-[#153F18] hover:bg-[#DCECD9]"
                    >
                      <span>Netback</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
