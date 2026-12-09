"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BookOpen, Sparkles } from "lucide-react";
import type { GeminiStructuredResponse } from "@/domain/gemini-schema";
import { SignInPromptCard } from "@/components/auth/SignInPromptCard";
import { SpeakAloudButton, VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";

export default function AdvisorPage() {
  const { locale, t, actor, firebaseConfigured } = useAppContext();
  const [commodityId, setCommodityId] = useState("onion");
  const [quantity, setQuantity] = useState(12);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    explanation: GeminiStructuredResponse;
    intentCategory?: string;
    provider: string;
    modelUsed: string;
    disclaimer: string;
  } | null>(null);

  const fetchExplanation = useCallback(
    async (overrideQuestion?: string) => {
      if (firebaseConfigured && !actor) {
        return;
      }
      setLoading(true);
      setError(null);
      const qToSend =
        overrideQuestion !== undefined ? overrideQuestion : question;
      try {
        const res = await fetch("/api/assistant/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locale,
            commodityId,
            quantity,
            unit: "quintal",
            userQuestion: qToSend.trim() || undefined,
          }),
        });
        if (!res.ok) {
          const errBody = (await res.json()) as { error?: { message?: string } };
          throw new Error(errBody.error?.message ?? "Failed to generate advice.");
        }
        const data = (await res.json()) as {
          explanation: GeminiStructuredResponse;
          intentCategory?: string;
          provider: string;
          modelUsed: string;
          disclaimer: string;
        };
        setResult(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Advisor unavailable.");
      } finally {
        setLoading(false);
      }
    },
    // Intentionally omit `question` so typing does not fire an API call on every keystroke
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, commodityId, quantity, firebaseConfigured, actor]
  );

  useEffect(() => {
    void fetchExplanation();
  }, [fetchExplanation]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#153F18]">
          {t.advisorCard.title}
        </h2>
        <p className="mt-1 text-sm text-[#4B574B]">
          Grounded AI explainer: all rupee figures are computed deterministically
          first; Gemini explains trade-offs, costs, and lot readiness without
          inventing prices or guaranteeing profits.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fetchExplanation();
        }}
        className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="adv-comm" className="block text-xs font-semibold">
              {t.forms.commodity}
            </label>
            <select
              id="adv-comm"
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
            <label htmlFor="adv-qty" className="block text-xs font-semibold">
              {t.forms.quantity} (quintal)
            </label>
            <input
              id="adv-qty"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="adv-q" className="block text-xs font-semibold">
              {t.advisorCard.askPlaceholder}
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="adv-q"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.advisorCard.askPlaceholder}
                className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
              <VoiceMicButton
                ariaLabel="Speak question to AI advisor"
                onTranscript={(txt) => setQuestion(txt)}
              />
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] rounded-xl bg-[#1B5E20] px-5 text-sm font-bold text-white hover:bg-[#144718]"
              >
                {loading ? t.forms.loading : t.advisorCard.askButton}
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            "Which mandi gives me the highest net payout for 12 quintals of onion?",
            "Is my FPO collective lot ready for buyers?",
            "Has my payment been processed?",
            "मला कांदा कुठे विकल्यावर जास्त पैसे मिळतील?",
            "आज की मंडी तुलना सरल हिंदी में समझाएं",
          ].map((sampleQ) => (
            <button
              key={sampleQ}
              type="button"
              onClick={() => {
                setQuestion(sampleQ);
                void fetchExplanation(sampleQ);
              }}
              className="rounded-full border border-[#D8D3C4] bg-[#FAF8F3] px-3 py-1.5 text-xs font-medium text-[#153F18] hover:bg-[#EBF3EB]"
            >
              {sampleQ}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      <SignInPromptCard featureName="Gemini AI Krishi Advisor" />

      {result && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#1B5E20]/30 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
                <h3 className="text-xl font-extrabold text-[#153F18]">
                  {result.explanation.headline}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {(result.explanation.intentCategory || result.intentCategory) && (
                  <span className="rounded-full border border-[#D8D3C4] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-bold text-[#4B574B]">
                    {result.explanation.intentCategory ?? result.intentCategory}
                  </span>
                )}
                <span className="rounded-full bg-[#EBF3EB] px-3 py-1 text-xs font-bold text-[#153F18]">
                  {result.provider === "gemini_api"
                    ? `${t.advisorUi.geminiProvider} (${result.modelUsed})`
                    : t.advisorUi.fallbackProvider}
                </span>
                <SpeakAloudButton
                  text={`${result.explanation.directAnswer ?? result.explanation.headline}. ${result.explanation.whyBetter}`}
                />
              </div>
            </div>

            {result.explanation.directAnswer && (
              <div className="mt-4 rounded-2xl border border-[#1B5E20]/20 bg-[#F7FAF7] p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#153F18]">
                  {t.advisorUi.directAnswer}
                </h4>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#182218]">
                  {result.explanation.directAnswer}
                </p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-[#F7FAF7] border border-[#DCE5DC] p-4">
                <h4 className="text-xs font-bold uppercase text-[#153F18]">
                  Recommended Option &amp; Net Payout Reason
                </h4>
                <p className="mt-1.5 text-sm text-[#182218]">
                  {result.explanation.whyBetter}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF8F3] border border-[#ECE7DA] p-4">
                <h4 className="text-xs font-bold uppercase text-[#92400E]">
                  Why Highest Headline Rate Can Mislead
                </h4>
                <p className="mt-1.5 text-sm text-[#182218]">
                  {result.explanation.whyHeadlineCanMislead}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF8F3] border border-[#ECE7DA] p-4">
                <h4 className="text-xs font-bold uppercase text-[#153F18]">
                  Itemised Cost Impact
                </h4>
                <p className="mt-1.5 text-sm text-[#182218]">
                  {result.explanation.costImpactSummary}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7FAF7] border border-[#DCE5DC] p-4">
                <h4 className="text-xs font-bold uppercase text-[#153F18]">
                  FPO Collective Selling &amp; Lot Readiness
                </h4>
                <p className="mt-1.5 text-sm text-[#182218]">
                  {result.explanation.collectiveSellingAdvice}{" "}
                  {result.explanation.lotReadinessReason}
                </p>
              </div>
            </div>

            {result.explanation.nextSteps && result.explanation.nextSteps.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#DCE5DC] bg-[#F7FAF7] p-4 text-xs text-[#153F18]">
                <p className="font-bold uppercase">{t.advisorUi.nextSteps}</p>
                <ul className="mt-1.5 list-disc pl-4 space-y-1">
                  {result.explanation.nextSteps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">{t.advisorUi.missingTitle}</p>
                  <ul className="mt-1 list-disc pl-4">
                    {result.explanation.missingInformation.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-amber-200">
                <BookOpen className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  <strong>{t.advisorUi.sourcesCited}</strong>{" "}
                  {result.explanation.citedRecordIds.join(", ")} —{" "}
                  {result.explanation.limitationsDisclaimer}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
