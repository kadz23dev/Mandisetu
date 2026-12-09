"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Layers, Sprout } from "lucide-react";
import type {
  CollectiveLot,
  FarmerPledge,
  LotReadinessSummary,
  WeightUnit,
} from "@/domain/types";
import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { useRealtimeRefresh } from "@/lib/realtime/useRealtimeUpdates";

interface LotWithReadiness {
  lot: CollectiveLot;
  readiness: LotReadinessSummary;
}

export default function FarmerPledgesPage() {
  const { t, actor, firebaseConfigured } = useAppContext();
  const [lots, setLots] = useState<LotWithReadiness[]>([]);
  const [pledges, setPledges] = useState<FarmerPledge[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fpoId, setFpoId] = useState("fpo-sahyadri");
  const [commodityId, setCommodityId] = useState("onion");
  const [variety, setVariety] = useState("Red Nasik");
  const [grade, setGrade] = useState("Grade A");
  const [quantity, setQuantity] = useState(12);
  const [unit, setUnit] = useState<WeightUnit>("quintal");
  const [harvestFrom, setHarvestFrom] = useState("2026-12-09");
  const [harvestTo, setHarvestTo] = useState("2026-12-18");
  const [pickupArea, setPickupArea] = useState("Junnar, Pune");
  const [qualityAck, setQualityAck] = useState(true);

  const loadData = useCallback(async () => {
    if (firebaseConfigured && !actor) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [lotsRes, pledgesRes] = await Promise.all([
        fetch("/api/fpo/lots", { cache: "no-store" }),
        fetch("/api/farmer/pledges", { cache: "no-store" }),
      ]);
      if (lotsRes.ok) {
        const ld = (await lotsRes.json()) as { lots: LotWithReadiness[] };
        setLots(ld.lots);
        if (ld.lots[0]?.lot.fpoId) {
          setFpoId(ld.lots[0].lot.fpoId);
        }
      }
      if (pledgesRes.ok) {
        const pd = (await pledgesRes.json()) as { pledges: FarmerPledge[] };
        setPledges(pd.pledges);
      }
    } catch {
      setError("Failed to load FPO lots and pledges.");
    } finally {
      setLoading(false);
    }
  }, [firebaseConfigured, actor]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeRefresh(loadData);

  const handleSubmitPledge = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/farmer/pledges", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": `farmer-plg-${Date.now()}`,
      },
      body: JSON.stringify({
        fpoId,
        commodityId,
        variety,
        grade,
        availableQuantity: quantity,
        unit,
        harvestFrom,
        harvestTo,
        pickupArea,
        pickupRadiusKm: 15,
        qualityAcknowledged: qualityAck,
      }),
    });
    const data = (await res.json()) as {
      pledge?: FarmerPledge;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to submit pledge.");
      return;
    }
    setFeedback(
      `Pledge ${data.pledge?.id ?? ""} submitted for FPO review and lot pooling.`
    );
    await loadData();
  };

  const handleCancelPledge = async (pledgeId: string) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/farmer/pledges/${pledgeId}/cancel`, {
      method: "POST",
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Could not cancel pledge.");
      return;
    }
    setFeedback(`Pledge ${pledgeId} cancelled.`);
    await loadData();
  };

  return (
    <RolePageGuard allowedRoles={["farmer", "admin"]}>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#153F18]">
            Find FPO Collective Lots &amp; My Pledges
          </h2>
          <p className="mt-1 text-sm text-[#4B574B]">
            Browse open collective lots, pledge compatible produce, and track your
            FPO approval &amp; allocation status.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSubmitPledge(e)}
            className="lg:col-span-5 rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
              <h3 className="text-lg font-extrabold text-[#153F18]">
                {t.forms.submitPledge}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fp-comm" className="block text-xs font-semibold">
                  {t.forms.commodity}
                </label>
                <select
                  id="fp-comm"
                  value={commodityId}
                  onChange={(e) => setCommodityId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                >
                  <option value="onion">Onion (कांदा)</option>
                  <option value="tomato">Tomato (टोमॅटो)</option>
                  <option value="soybean">Soybean (सोयाबीन)</option>
                  <option value="cotton">Cotton (कापूस)</option>
                </select>
              </div>
              <div>
                <label htmlFor="fp-grade" className="block text-xs font-semibold">
                  {t.forms.grade}
                </label>
                <select
                  id="fp-grade"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                >
                  <option value="Grade A">Grade A</option>
                  <option value="Grade B">Grade B</option>
                  <option value="Grade C">Grade C</option>
                  <option value="FAQ">FAQ</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fp-var" className="block text-xs font-semibold">
                  {t.forms.variety}
                </label>
                <input
                  id="fp-var"
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="fp-qty" className="block text-xs font-semibold">
                    {t.forms.quantity}
                  </label>
                  <input
                    id="fp-qty"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fp-unit" className="block text-xs font-semibold">
                    {t.forms.unit}
                  </label>
                  <select
                    id="fp-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as WeightUnit)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-2 text-sm"
                  >
                    <option value="quintal">qtl</option>
                    <option value="kg">kg</option>
                    <option value="tonne">t</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fp-from" className="block text-xs font-semibold">
                  Harvest From
                </label>
                <input
                  id="fp-from"
                  type="date"
                  value={harvestFrom}
                  onChange={(e) => setHarvestFrom(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="fp-to" className="block text-xs font-semibold">
                  Harvest To
                </label>
                <input
                  id="fp-to"
                  type="date"
                  value={harvestTo}
                  onChange={(e) => setHarvestTo(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="fp-area" className="block text-xs font-semibold">
                Pickup Taluka / Village
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="fp-area"
                  type="text"
                  value={pickupArea}
                  onChange={(e) => setPickupArea(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] px-3 text-sm"
                />
                <VoiceMicButton
                  ariaLabel="Speak pickup area"
                  onTranscript={(txt) => setPickupArea(txt)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#2B372B]">
              <input
                type="checkbox"
                checked={qualityAck}
                onChange={(e) => setQualityAck(e.target.checked)}
                className="h-4 w-4 accent-[#1B5E20]"
              />
              <span>I acknowledge FPO grading &amp; moisture standards</span>
            </label>

            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-[#1B5E20] px-4 text-sm font-bold text-white hover:bg-[#144718]"
            >
              {t.forms.submitPledge}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#153F18]">
                  Open FPO Collective Lots
                </h3>
              </div>
              {loading ? (
                <p className="mt-3 text-sm text-[#4B574B]">{t.forms.loading}</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {lots.map(({ lot, readiness }) => (
                    <div
                      key={lot.id}
                      className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-[#153F18]">{lot.title}</h4>
                        <span className="rounded-full bg-[#EBF3EB] px-3 py-0.5 text-xs font-bold text-[#153F18]">
                          {lot.status} • {readiness.pooledQuantityQuintal}/
                          {readiness.targetQuantityQuintal} qtl
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#4B574B]">
                        {lot.fpoName} • Grades: {lot.acceptedGrades.join(", ")} •
                        Pickup: {lot.pickupArea}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
              <h3 className="text-lg font-extrabold text-[#153F18]">
                My Produce Pledges
              </h3>
              <div className="mt-3 space-y-2.5">
                {pledges.length === 0 ? (
                  <p className="text-sm text-[#4B574B]">No pledges submitted yet.</p>
                ) : (
                  pledges.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-bold text-[#153F18]">
                          {p.commodityId} ({p.variety} • {p.grade}) —{" "}
                          {p.availableQuantity} {p.unit}
                        </p>
                        <p className="text-xs text-[#4B574B]">
                          Status: <strong>{p.status}</strong> • Allocated:{" "}
                          {p.allocatedQuantity} {p.unit}
                        </p>
                      </div>
                      {p.allocatedQuantity === 0 && p.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => void handleCancelPledge(p.id)}
                          className="min-h-[38px] rounded-xl border border-red-300 bg-white px-3 text-xs font-bold text-red-800 hover:bg-red-50"
                        >
                          Cancel Pledge
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </RolePageGuard>
  );
}
