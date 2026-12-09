"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type { GeminiStructuredResponse } from "@/domain/gemini-schema";
import { formatINR } from "@/domain/money";
import type { NetbackResult, WeightUnit } from "@/domain/types";
import { SpeakAloudButton, VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function NetbackPage() {
  const { locale, t } = useAppContext();

  // Form state stays preserved across language switches!
  const [commodityId, setCommodityId] = useState("onion");
  const [quantity, setQuantity] = useState(12);
  const [unit, setUnit] = useState<WeightUnit>("quintal");
  const [grade, setGrade] = useState("Grade A");
  const [variety, setVariety] = useState("Red Nasik");

  // Custom editable cost overrides for market comparison sensitivity
  const [overrideTarget, setOverrideTarget] = useState<string>("all");
  const [customTransport, setCustomTransport] = useState<string>("");
  const [customLoading, setCustomLoading] = useState<string>("");
  const [customCommissionPct, setCustomCommissionPct] = useState<string>("");
  const [customQualityDed, setCustomQualityDed] = useState<string>("");
  const [farmerNote, setFarmerNote] = useState("");

  const [results, setResults] = useState<NetbackResult[]>([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    explanation: GeminiStructuredResponse;
    provider: string;
    disclaimer: string;
  } | null>(null);

  // Support deep-link query params from Voice Command modal
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const c = sp.get("commodity");
    const q = sp.get("qty");
    if (c) setCommodityId(c);
    if (q && Number(q) > 0) setQuantity(Number(q));
  }, []);

  const runComparison = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overrides =
        customTransport || customLoading || customCommissionPct || customQualityDed
          ? [
              {
                optionId: overrideTarget || "all",
                transportRupeesPerUnit: customTransport
                  ? Number(customTransport)
                  : undefined,
                loadingRupeesPerUnit: customLoading
                  ? Number(customLoading)
                  : undefined,
                commissionPercent: customCommissionPct
                  ? Number(customCommissionPct)
                  : undefined,
                qualityDeductionRupees: customQualityDed
                  ? Number(customQualityDed)
                  : undefined,
              },
            ]
          : undefined;

      const res = await fetch("/api/netback/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commodityId,
          quantity,
          unit,
          grade,
          variety,
          costOverrides: overrides,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json()) as { error?: { message?: string } };
        throw new Error(errBody.error?.message ?? "Netback calculation failed.");
      }
      const data = (await res.json()) as {
        rankedOptions: NetbackResult[];
        notice: string;
      };
      setResults(data.rankedOptions);
      setNotice(data.notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calculation failed.");
    } finally {
      setLoading(false);
    }
  }, [
    commodityId,
    quantity,
    unit,
    grade,
    variety,
    overrideTarget,
    customTransport,
    customLoading,
    customCommissionPct,
    customQualityDed,
  ]);

  useEffect(() => {
    void runComparison();
  }, [runComparison]);

  const askGeminiExplanation = async () => {
    setAiLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          commodityId,
          quantity,
          unit,
          grade,
          userQuestion: farmerNote.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json()) as { error?: { message?: string } };
        throw new Error(errBody.error?.message ?? "AI explanation unavailable.");
      }
      const data = (await res.json()) as {
        explanation: GeminiStructuredResponse;
        provider: string;
        disclaimer: string;
      };
      setAiResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI explanation unavailable.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#153F18]">
          {t.nav.netback}
        </h2>
        <p className="mt-1 text-sm text-[#4B574B]">{t.banners.estimateDisclaimer}</p>
        {notice && <p className="mt-1 text-xs font-semibold text-amber-800">{notice}</p>}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runComparison();
        }}
        className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="nb-commodity" className="block text-sm font-semibold">
              {t.forms.commodity}
            </label>
            <select
              id="nb-commodity"
              value={commodityId}
              onChange={(e) => setCommodityId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="onion">Onion (कांदा / प्याज)</option>
              <option value="soybean">Soybean (सोयाबीन)</option>
              <option value="turmeric">Turmeric (हळद / हल्दी)</option>
              <option value="tomato">Tomato (टोमॅटो / टमाटर)</option>
            </select>
          </div>

          <div>
            <label htmlFor="nb-qty" className="block text-sm font-semibold">
              {t.forms.quantity}
            </label>
            <input
              id="nb-qty"
              type="number"
              min="0.1"
              step="0.1"
              required
              value={quantity}
              onChange={(e) => setQuantity(Math.max(0.1, Number(e.target.value)))}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="nb-unit" className="block text-sm font-semibold">
              {t.forms.unit}
            </label>
            <select
              id="nb-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as WeightUnit)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="quintal">Quintal (100 kg)</option>
              <option value="kg">Kilogram (kg)</option>
              <option value="tonne">Tonne (1000 kg)</option>
            </select>
          </div>

          <div>
            <label htmlFor="nb-grade" className="block text-sm font-semibold">
              {t.forms.grade}
            </label>
            <select
              id="nb-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="Grade A">Grade A</option>
              <option value="Grade B">Grade B</option>
              <option value="FAQ">FAQ</option>
              <option value="Finger A">Finger A</option>
            </select>
          </div>

          <div>
            <label htmlFor="nb-variety" className="block text-sm font-semibold">
              {t.forms.variety}
            </label>
            <input
              id="nb-variety"
              type="text"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
        </div>

        {/* Custom Cost Assumptions */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#ECE7DA] pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="nb-override-target" className="block text-xs font-semibold text-[#4B574B]">
              Apply cost overrides to
            </label>
            <select
              id="nb-override-target"
              value={overrideTarget}
              onChange={(e) => setOverrideTarget(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            >
              <option value="all">All Compared Markets</option>
              {results.map((r) => (
                <option key={r.optionId} value={r.optionId}>
                  {r.marketName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nb-transport" className="block text-xs font-semibold text-[#4B574B]">
              {t.costs.transport} override (₹/{unit})
            </label>
            <input
              id="nb-transport"
              type="number"
              min="0"
              placeholder="Auto (e.g. 120)"
              value={customTransport}
              onChange={(e) => setCustomTransport(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="nb-loading" className="block text-xs font-semibold text-[#4B574B]">
              {t.costs.loading} override (₹/{unit})
            </label>
            <input
              id="nb-loading"
              type="number"
              min="0"
              placeholder="Auto (e.g. 40)"
              value={customLoading}
              onChange={(e) => setCustomLoading(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="nb-comm" className="block text-xs font-semibold text-[#4B574B]">
              {t.costs.commission} (%)
            </label>
            <input
              id="nb-comm"
              type="number"
              min="0"
              max="25"
              step="0.5"
              placeholder="0"
              value={customCommissionPct}
              onChange={(e) => setCustomCommissionPct(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="nb-qual" className="block text-xs font-semibold text-[#4B574B]">
              {t.costs.quality_deduction} (₹ fixed)
            </label>
            <input
              id="nb-qual"
              type="number"
              min="0"
              placeholder="0"
              value={customQualityDed}
              onChange={(e) => setCustomQualityDed(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
        </div>

        {/* Voice-enabled Note / Question + Actions */}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
          <div className="flex-1 min-w-[240px]">
            <label htmlFor="nb-note" className="block text-xs font-semibold text-[#4B574B]">
              {t.advisorCard.askPlaceholder}
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="nb-note"
                type="text"
                value={farmerNote}
                onChange={(e) => setFarmerNote(e.target.value)}
                placeholder={t.advisorCard.askPlaceholder}
                className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
              <VoiceMicButton
                ariaLabel="Dictate question for AI advisor"
                onTranscript={(text) => setFarmerNote(text)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1B5E20] px-5 text-sm font-bold text-white hover:bg-[#144718] disabled:opacity-50"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>{t.forms.calculateNetback}</span>
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void askGeminiExplanation()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#1B5E20] bg-[#EBF3EB] px-5 text-sm font-bold text-[#153F18] hover:bg-[#DCECD9]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{aiLoading ? t.forms.loading : t.advisorCard.askButton}</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Gemini Grounded Explanation Drawer */}
      {aiResult && (
        <section
          aria-labelledby="nb-ai-title"
          className="rounded-3xl border-2 border-[#1B5E20]/30 bg-white p-6 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
              <h3 id="nb-ai-title" className="text-lg font-extrabold text-[#153F18]">
                {aiResult.explanation.headline}
              </h3>
              <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-xs font-bold text-[#153F18]">
                {aiResult.provider === "gemini_api" ? "Gemini AI" : "Deterministic Explainer"}
              </span>
            </div>
            <SpeakAloudButton
              text={`${aiResult.explanation.headline}. ${aiResult.explanation.whyBetter} ${aiResult.explanation.whyHeadlineCanMislead}`}
            />
          </div>
          <p className="text-sm font-medium text-[#182218]">
            {aiResult.explanation.directAnswer ?? aiResult.explanation.whyBetter}
          </p>
          {aiResult.explanation.directAnswer && (
            <p className="text-sm text-[#4B574B]">{aiResult.explanation.whyBetter}</p>
          )}
          <p className="text-sm text-[#4B574B]">
            <strong>Headline vs Net:</strong> {aiResult.explanation.whyHeadlineCanMislead}
          </p>
          <p className="text-sm text-[#153F18]">
            <strong>FPO Collective Insight:</strong> {aiResult.explanation.collectiveSellingAdvice}
          </p>
          <p className="text-xs text-[#6B5A3E]">{aiResult.disclaimer}</p>
        </section>
      )}

      {/* Side-by-Side Market Comparison Summary */}
      {results.length > 0 && (
        <section
          aria-label="Market Comparison Table"
          className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-[#153F18]">
              Side-by-Side Market Comparison ({results.length} options)
            </h3>
            {results.length > 1 && results[0] ? (
              <span className="rounded-full bg-[#EBF3EB] px-3 py-1 text-xs font-bold text-[#153F18]">
                Best Net: {results[0].marketName} ({formatINR(results[0].estimatedNetPaise)})
              </span>
            ) : null}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECE7DA] text-xs uppercase text-[#4B574B]">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Market</th>
                  <th className="py-2 pr-3">Headline / qtl</th>
                  <th className="py-2 pr-3">Gross Value</th>
                  <th className="py-2 pr-3">Total Costs</th>
                  <th className="py-2 pr-3">Estimated Net</th>
                  <th className="py-2">Net / qtl</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE0]">
                {results.map((item) => (
                  <tr
                    key={item.optionId}
                    className={item.rank === 1 ? "bg-[#F7FAF7] font-semibold" : ""}
                  >
                    <td className="py-2.5 pr-3">#{item.rank}</td>
                    <td className="py-2.5 pr-3 text-[#153F18]">{item.marketName}</td>
                    <td className="py-2.5 pr-3">{formatINR(item.headlinePricePerQuintalPaise)}</td>
                    <td className="py-2.5 pr-3">{formatINR(item.grossValuePaise)}</td>
                    <td className="py-2.5 pr-3 text-amber-900">
                      -{formatINR(item.totalCostsPaise)}
                    </td>
                    <td className="py-2.5 pr-3 font-extrabold text-[#153F18]">
                      {formatINR(item.estimatedNetPaise)}
                    </td>
                    <td className="py-2.5">{formatINR(item.estimatedNetPerQuintalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Ranked Selling Option Cards */}
      <div className="space-y-4" aria-live="polite">
        {results.map((item) => (
          <article
            key={item.optionId}
            className={`rounded-3xl border bg-white p-6 shadow-sm ${
              item.rank === 1 ? "border-[#1B5E20] ring-2 ring-[#1B5E20]/15" : "border-[#E4DFD0]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1B5E20] px-3 py-0.5 text-xs font-bold text-white">
                    Rank #{item.rank}
                  </span>
                  {item.rank === 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-0.5 text-xs font-bold text-[#92400E]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.marketTable.bestOption}
                    </span>
                  )}
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-[#4B574B]">
                    {item.isDemo ? "DEMO SYNTHETIC" : item.provider} • {item.observedOn}
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-extrabold text-[#153F18]">
                  {item.marketName}
                </h3>
                <p className="mt-1 text-sm text-[#3A473A]">{item.whyRankedHere}</p>
              </div>

              <div className="rounded-2xl bg-[#EBF3EB] px-5 py-3 text-right">
                <p className="text-xs font-semibold text-[#153F18]">
                  {t.hero.totalNetLabel} (Estimate)
                </p>
                <p className="text-3xl font-extrabold text-[#1B5E20] tabular-nums">
                  {formatINR(item.estimatedNetPaise)}
                </p>
                <p className="text-xs font-bold text-[#153F18] tabular-nums">
                  {formatINR(item.estimatedNetPerQuintalPaise)} / quintal
                </p>
              </div>
            </div>

            {/* Itemised Cost Breakdown */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#ECE7DA] pt-4 md:grid-cols-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#5A665A]">
                  Itemised Calculation
                </h4>
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <dt>
                      Gross Value ({item.normalizedQuantityQuintal} qtl ×{" "}
                      {formatINR(item.headlinePricePerQuintalPaise)})
                    </dt>
                    <dd className="font-bold tabular-nums">
                      {formatINR(item.grossValuePaise)}
                    </dd>
                  </div>
                  {item.costLines.map((c) => (
                    <div key={c.id} className="flex justify-between text-[#5B4D36]">
                      <dt>
                        − {t.costs[c.costType]}{" "}
                        <span className="text-xs text-[#4B574B]">
                          ({c.assumptionNote} • {c.sourceType})
                        </span>
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        −{formatINR(c.computedPaise)}
                      </dd>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-[#ECE7DA] pt-1.5 font-extrabold text-[#153F18]">
                    <dt>Estimated Net Realisation</dt>
                    <dd className="tabular-nums">{formatINR(item.estimatedNetPaise)}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#5A665A]">
                  Assumptions &amp; Warnings
                </h4>
                <p className="text-xs text-[#4B574B]">
                  User-entered cost lines: <strong>{item.userProvidedCostCount}</strong> • Estimated/Demo cost lines: <strong>{item.estimatedCostCount}</strong>
                </p>
                {item.warnings.map((w, i) => (
                  <p
                    key={i}
                    className="flex items-start gap-1.5 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{w}</span>
                  </p>
                ))}
                {item.missingAssumptions.map((m, i) => (
                  <p key={i} className="text-xs text-[#6B5A3E]">
                    • Missing: {m}
                  </p>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
