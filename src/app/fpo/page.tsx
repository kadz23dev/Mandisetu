"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  IndianRupee,
  Plus,
  Scale,
  ShieldAlert,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import type {
  BuyerOffer,
  CollectiveLot,
  FarmerPledge,
  LotReadinessSummary,
  SettlementEntry,
  WeightUnit,
} from "@/domain/types";
import { convertQuantity } from "@/domain/units";
import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { SignInPromptCard } from "@/components/auth/SignInPromptCard";
import { VoiceMicButton } from "@/components/voice/VoiceSupport";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { useRealtimeRefresh } from "@/lib/realtime/useRealtimeUpdates";

interface LotWithReadiness {
  lot: CollectiveLot;
  readiness: LotReadinessSummary;
}

export default function FpoCollectivePage() {
  const { t, actor, firebaseConfigured, switchDemoRole } = useAppContext();
  const [lots, setLots] = useState<LotWithReadiness[]>([]);
  const [pledges, setPledges] = useState<FarmerPledge[]>([]);
  const [members, setMembers] = useState<
    Array<{ uid: string; displayName: string; district?: string; pledgeCount: number }>
  >([]);
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [totalPayoutPaise, setTotalPayoutPaise] = useState(0);
  const [showCreateLotForm, setShowCreateLotForm] = useState(false);
  const [lotTitle, setLotTitle] = useState("Red Nasik Grade A Bulk Lot");
  const [lotTargetQty, setLotTargetQty] = useState(60);
  const [lotVariety, setLotVariety] = useState("Red Nasik");
  const [lotPickupArea, setLotPickupArea] = useState("Junnar, Pune");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Farmer pledge form state
  const [commodityId, setCommodityId] = useState("onion");
  const [variety, setVariety] = useState("Red Nasik");
  const [grade, setGrade] = useState("Grade A");
  const [quantity, setQuantity] = useState(12);
  const [unit, setUnit] = useState<WeightUnit>("quintal");
  const [harvestFrom, setHarvestFrom] = useState("2026-12-09");
  const [harvestTo, setHarvestTo] = useState("2026-12-18");
  const [pickupArea, setPickupArea] = useState("Junnar, Pune");
  const [pickupRadiusKm, setPickupRadiusKm] = useState(15);
  const [qualityAck, setQualityAck] = useState(true);

  const loadWorkspace = useCallback(async () => {
    if (firebaseConfigured && !actor) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [lotsRes, pledgesRes, membersRes, marketRes, ordersRes] = await Promise.all([
        fetch("/api/fpo/lots", { cache: "no-store" }),
        fetch("/api/farmer/pledges", { cache: "no-store" }),
        fetch("/api/fpo/members", { cache: "no-store" }),
        fetch("/api/buyer/marketplace", { cache: "no-store" }),
        fetch("/api/fpo/orders", { cache: "no-store" }),
      ]);
      if (lotsRes.ok) {
        const ld = (await lotsRes.json()) as { lots: LotWithReadiness[] };
        setLots(ld.lots);
      }
      if (pledgesRes.ok) {
        const pd = (await pledgesRes.json()) as { pledges: FarmerPledge[] };
        setPledges(pd.pledges);
      }
      if (membersRes.ok) {
        const md = (await membersRes.json()) as {
          members: Array<{
            uid: string;
            displayName: string;
            district?: string;
            pledgeCount: number;
          }>;
        };
        setMembers(md.members);
      }
      if (marketRes.ok) {
        const mk = (await marketRes.json()) as { offers?: BuyerOffer[] };
        setOffers(mk.offers ?? []);
      }
      if (ordersRes.ok) {
        const od = (await ordersRes.json()) as {
          settlements?: SettlementEntry[];
        };
        const sumPaise = (od.settlements ?? []).reduce(
          (acc, s) => acc + (s.netPayablePaise ?? 0),
          0
        );
        setTotalPayoutPaise(sumPaise);
      }
    } catch {
      setError("Failed to load FPO collective workspace.");
    } finally {
      setLoading(false);
    }
  }, [firebaseConfigured, actor]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useRealtimeRefresh(loadWorkspace);

  const handleCreatePledge = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/farmer/pledges", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        fpoId: "fpo-sahyadri",
        commodityId,
        variety,
        grade,
        availableQuantity: quantity,
        unit,
        harvestFrom,
        harvestTo,
        pickupArea,
        pickupRadiusKm,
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
      `Pledge ${data.pledge?.id} submitted (${quantity} ${unit} ${grade}).`
    );
    await loadWorkspace();
  };

  const handleAllocate = async (
    lotId: string,
    pledgeId: string,
    allocQty: number
  ) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/fpo/lots/${lotId}/allocate-pledge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({ pledgeId, quantity: allocQty }),
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Allocation failed.");
      return;
    }
    setFeedback(`Allocated ${allocQty} qtl from pledge ${pledgeId} atomically.`);
    await loadWorkspace();
  };

  const handleCancelPledge = async (pledgeId: string) => {
    setError(null);
    const res = await fetch(`/api/farmer/pledges/${pledgeId}/cancel`, {
      method: "PATCH",
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Cancel failed.");
      return;
    }
    setFeedback(`Cancelled pledge ${pledgeId}.`);
    await loadWorkspace();
  };

  const handleCreateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/fpo/lots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: lotTitle.trim(),
        commodityId,
        variety: lotVariety.trim(),
        acceptedGrades: [grade],
        targetQuantity: lotTargetQty,
        unit: "quintal",
        harvestWindowStart: harvestFrom,
        harvestWindowEnd: harvestTo,
        pickupArea: lotPickupArea.trim(),
        maxPickupRadiusKm: 40,
      }),
    });
    const data = (await res.json()) as {
      lot?: CollectiveLot;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(data.error?.message ?? "Failed to create collective lot.");
      return;
    }
    setFeedback(`Created collective lot "${data.lot?.title ?? lotTitle}".`);
    setShowCreateLotForm(false);
    await loadWorkspace();
  };

  const totalPledgedQuintal = pledges
    .filter((p) => p.status !== "cancelled" && p.status !== "rejected")
    .reduce((sum, p) => sum + convertQuantity(p.availableQuantity, p.unit, "quintal"), 0);
  const pendingPledgesCount = pledges.filter((p) => p.status === "submitted").length;
  const pendingOffersCount = offers.filter((o) => o.status === "submitted").length;

  return (
    <RolePageGuard allowedRoles={["fpo_manager", "admin"]}>
    <div className="space-y-6">
      <section id="dashboard" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#153F18]">
              FPO Operational Control Centre
            </h2>
            <p className="mt-1 text-sm text-[#4B574B]">
              Review farmer pledges, build compatible collective lots, compare
              buyer offers, record weighments, and reconcile payouts.
            </p>
          </div>

          {/* Quick demo role toggle for testing Farmer vs FPO Manager views */}
          {actor?.isDemoSession && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void switchDemoRole("farmer")}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                  actor.role === "farmer"
                    ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                    : "border-[#D8D3C4] bg-white"
                }`}
              >
                {t.roles.farmer}
              </button>
              <button
                type="button"
                onClick={() => void switchDemoRole("fpo_manager")}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                  actor.role === "fpo_manager"
                    ? "border-[#1B5E20] bg-[#1B5E20] text-white"
                    : "border-[#D8D3C4] bg-white"
                }`}
              >
                {t.roles.fpo_manager}
              </button>
            </div>
          )}
        </div>

        {/* 5 Operational KPI Cards (Computed from actual FPO records) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
              <Users className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>FPO Members</span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {members.length}
            </p>
            <p className="mt-1 text-[11px] text-[#4B574B]">Registered farmers</p>
          </div>

          <div className="rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
              <ClipboardCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>Total Pledged</span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {totalPledgedQuintal.toFixed(1)} qtl
            </p>
            <p className="mt-1 text-[11px] text-[#4B574B]">
              {pendingPledgesCount} pending review
            </p>
          </div>

          <div className="rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
              <Boxes className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>Active Lots</span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {lots.length}
            </p>
            <p className="mt-1 text-[11px] text-[#4B574B]">
              {lots.filter((l) => l.readiness.isReadyForOffer).length} ready for buyers
            </p>
          </div>

          <div className="rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
              <Store className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>Buyer Offers</span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              {pendingOffersCount}
            </p>
            <p className="mt-1 text-[11px] text-[#4B574B]">
              {offers.length} total offers
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5A665A]">
              <IndianRupee className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
              <span>Total Payouts</span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#153F18] tabular-nums">
              ₹{Math.round(totalPayoutPaise / 100).toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-[11px] text-[#4B574B]">Settled to farmers</p>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5DC] bg-[#F7FAF7] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowCreateLotForm(true);
                document.getElementById("lots")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Lot</span>
            </button>
            <a
              href="#lots"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1B5E20] bg-white px-4 text-xs font-bold text-[#153F18] hover:bg-[#EBF3EB]"
            >
              <Boxes className="h-4 w-4" aria-hidden="true" />
              <span>Post to Buyers</span>
            </a>
            <Link
              href="/orders#weighment"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3]"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>Record Weighment</span>
            </Link>
            <Link
              href="/orders#weighment"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-4 text-xs font-bold text-[#182218] hover:bg-[#FAF8F3]"
            >
              <IndianRupee className="h-4 w-4" aria-hidden="true" />
              <span>Process Payouts</span>
            </Link>
          </div>
          <p className="text-[11px] font-medium text-[#4B574B]">
            Workflow: Farmer Pledges → Collective Lots → Buyer Offers → Orders &amp; Dispatch → Weighment &amp; Payouts
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950"
        >
          {feedback}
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

      <SignInPromptCard featureName="Farmer Pledges & FPO Collective Lots" />

      {/* Farmer Pledge Submission Form */}
      {(actor?.role === "farmer" || actor?.role === "fpo_manager" || actor?.role === "admin") && (
        <section
          aria-labelledby="pledge-form-title"
          className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm"
        >
          <h3
            id="pledge-form-title"
            className="flex items-center gap-2 text-lg font-extrabold text-[#153F18]"
          >
            <Plus className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
            <span>{t.forms.submitPledge}</span>
          </h3>

          <form
            onSubmit={handleCreatePledge}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label htmlFor="plg-comm" className="block text-xs font-semibold">
                {t.forms.commodity}
              </label>
              <select
                id="plg-comm"
                value={commodityId}
                onChange={(e) => setCommodityId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="onion">Onion</option>
                <option value="soybean">Soybean</option>
                <option value="turmeric">Turmeric</option>
              </select>
            </div>
            <div>
              <label htmlFor="plg-var" className="block text-xs font-semibold">
                {t.forms.variety}
              </label>
              <input
                id="plg-var"
                type="text"
                required
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="plg-grade" className="block text-xs font-semibold">
                {t.forms.grade}
              </label>
              <select
                id="plg-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              >
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="Grade C">Grade C</option>
                <option value="FAQ">FAQ</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="plg-qty" className="block text-xs font-semibold">
                  {t.forms.quantity}
                </label>
                <input
                  id="plg-qty"
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="plg-unit" className="block text-xs font-semibold">
                  {t.forms.unit}
                </label>
                <select
                  id="plg-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as WeightUnit)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                >
                  <option value="quintal">Quintal</option>
                  <option value="kg">kg</option>
                  <option value="tonne">Tonne</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="plg-from" className="block text-xs font-semibold">
                {t.forms.harvestFrom}
              </label>
              <input
                id="plg-from"
                type="date"
                required
                value={harvestFrom}
                onChange={(e) => setHarvestFrom(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="plg-to" className="block text-xs font-semibold">
                {t.forms.harvestTo}
              </label>
              <input
                id="plg-to"
                type="date"
                required
                value={harvestTo}
                onChange={(e) => setHarvestTo(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="plg-area" className="block text-xs font-semibold">
                {t.forms.pickupArea} (Voice Typing Supported)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="plg-area"
                  type="text"
                  required
                  value={pickupArea}
                  onChange={(e) => setPickupArea(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-3 text-sm"
                />
                <VoiceMicButton
                  ariaLabel="Dictate pickup village or area"
                  onTranscript={(txt) => setPickupArea(txt)}
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center gap-3">
              <input
                id="plg-ack"
                type="checkbox"
                checked={qualityAck}
                onChange={(e) => setQualityAck(e.target.checked)}
                className="h-5 w-5 rounded border-[#D8D3C4] accent-[#1B5E20]"
              />
              <label htmlFor="plg-ack" className="text-xs text-[#2A382A]">
                Acknowledge sorting, breathable mesh bags, and FPO weighbridge
                rules (pickup radius ~{pickupRadiusKm} km)
              </label>
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-3">
              <label htmlFor="plg-rad" className="text-xs font-semibold">
                Radius (km)
              </label>
              <input
                id="plg-rad"
                type="number"
                min="1"
                max="300"
                value={pickupRadiusKm}
                onChange={(e) => setPickupRadiusKm(Number(e.target.value))}
                className="min-h-[44px] w-20 rounded-xl border border-[#D8D3C4] bg-[#FAF8F3] px-2 text-sm"
              />
              <button
                type="submit"
                className="min-h-[46px] rounded-xl bg-[#1B5E20] px-6 text-sm font-bold text-white hover:bg-[#144718]"
              >
                {t.forms.submitPledge}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Collective Lots & Compatibility Analyzer */}
      <section id="lots" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#153F18]">
              Collective Lots &amp; Lot Readiness ({lots.length})
            </h3>
            <p className="text-xs text-[#4B574B]">
              Check quantity target, grade compatibility, and harvest windows before publishing to reviewed buyers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateLotForm((prev) => !prev)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1B5E20] bg-white px-4 text-xs font-bold text-[#153F18] hover:bg-[#EBF3EB]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{showCreateLotForm ? "Hide Create Lot" : "New Collective Lot"}</span>
          </button>
        </div>

        {showCreateLotForm && (
          <form
            onSubmit={handleCreateLot}
            className="grid grid-cols-1 gap-4 rounded-3xl border border-[#DCE5DC] bg-[#F7FAF7] p-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="sm:col-span-2">
              <label htmlFor="lot-title" className="block text-xs font-semibold">
                Lot Title
              </label>
              <input
                id="lot-title"
                type="text"
                required
                value={lotTitle}
                onChange={(e) => setLotTitle(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lot-variety" className="block text-xs font-semibold">
                Variety
              </label>
              <input
                id="lot-variety"
                type="text"
                required
                value={lotVariety}
                onChange={(e) => setLotVariety(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lot-target" className="block text-xs font-semibold">
                Target Quantity (qtl)
              </label>
              <input
                id="lot-target"
                type="number"
                min="1"
                required
                value={lotTargetQty}
                onChange={(e) => setLotTargetQty(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lot-pickup" className="block text-xs font-semibold">
                Pickup Belt / Collection Centre
              </label>
              <input
                id="lot-pickup"
                type="text"
                required
                value={lotPickupArea}
                onChange={(e) => setLotPickupArea(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex items-end justify-end">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#1B5E20] px-6 text-sm font-bold text-white hover:bg-[#144718]"
              >
                Create Collective Lot
              </button>
            </div>
          </form>
        )}

      {loading ? (
        <div className="rounded-3xl border border-[#E4DFD0] bg-white p-8 text-center text-sm">
          {t.forms.loading}
        </div>
      ) : (
        <div className="space-y-5">
          {lots.map(({ lot, readiness }) => (
            <section
              key={lot.id}
              className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF3EB] px-3 py-0.5 text-xs font-bold text-[#153F18]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {lot.fpoName}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      {lot.status.toUpperCase()}
                    </span>
                    {(lot.status === "collecting" || lot.status === "ready") && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/fpo/lots/${lot.id}/publish`, {
                            method: "POST",
                          });
                          if (res.ok) {
                            setFeedback(`Lot "${lot.title}" published to reviewed buyers.`);
                            await loadWorkspace();
                          }
                        }}
                        className="min-h-[32px] rounded-full bg-[#1B5E20] px-3 text-[11px] font-bold text-white hover:bg-[#144718]"
                      >
                        Publish to Buyers →
                      </button>
                    )}
                  </div>
                  <h3 className="mt-2 text-xl font-extrabold text-[#153F18]">
                    {lot.title}
                  </h3>
                  <p className="text-xs text-[#4B574B]">
                    Variety: {lot.variety} • Accepted Grades:{" "}
                    <strong>{lot.acceptedGrades.join(", ")}</strong> • Harvest
                    Window: {lot.harvestWindowStart} to {lot.harvestWindowEnd} •
                    Pickup Belt: {lot.pickupArea} (≤{lot.maxPickupRadiusKm} km)
                  </p>
                </div>

                <div className="min-w-[210px] rounded-2xl border border-[#DCE5DC] bg-[#F7FAF7] p-4">
                  <div className="flex justify-between text-xs font-bold text-[#153F18]">
                    <span>Pooled vs Target</span>
                    <span>
                      {readiness.pooledQuantityQuintal} /{" "}
                      {readiness.targetQuantityQuintal} qtl (
                      {readiness.readinessPercent}%)
                    </span>
                  </div>
                  <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[#DCE4DC]">
                    <div
                      className="h-full rounded-full bg-[#1B5E20]"
                      style={{ width: `${readiness.readinessPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#4B574B]">
                    Shortfall: <strong>{readiness.shortfallQuintal} qtl</strong>{" "}
                    • Ready for buyer offers:{" "}
                    <strong>{readiness.isReadyForOffer ? "YES" : "NO"}</strong>
                  </p>
                </div>
              </div>

              {/* Compatible vs Excluded Pledges (FPO Manager & Farmer transparent view) */}
              {(actor?.role === "fpo_manager" || actor?.role === "admin") && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 border-t border-[#ECE7DA] pt-4">
                  {/* Compatible */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <span>
                        Compatible Unallocated Pledges (
                        {readiness.compatiblePledges.length})
                      </span>
                    </h4>
                    <div className="mt-3 space-y-2">
                      {readiness.compatiblePledges.length === 0 ? (
                        <p className="text-xs text-[#4B574B]">
                          All compatible pledges are already allocated.
                        </p>
                      ) : (
                        readiness.compatiblePledges.map((ev) => (
                          <div
                            key={ev.pledge.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 border border-emerald-200 text-xs"
                          >
                            <div>
                              <p className="font-bold text-[#153F18]">
                                {ev.pledge.farmerAlias}
                              </p>
                              <p className="text-[#4B574B]">
                                {ev.remainingQuantityInLotUnit} {lot.unit} •{" "}
                                {ev.pledge.grade} • {ev.pledge.pickupArea}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAllocate(
                                  lot.id,
                                  ev.pledge.id,
                                  ev.remainingQuantityInLotUnit
                                )
                              }
                              className="min-h-[40px] rounded-xl bg-[#1B5E20] px-3 text-xs font-bold text-white hover:bg-[#144718]"
                            >
                              Allocate {ev.remainingQuantityInLotUnit} {lot.unit}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Excluded Incompatible Pledges */}
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-amber-950">
                      <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
                      <span>
                        Excluded Incompatible / Fully Allocated (
                        {readiness.excludedPledges.length})
                      </span>
                    </h4>
                    <div className="mt-3 space-y-2">
                      {readiness.excludedPledges.map((ev) => (
                        <div
                          key={ev.pledge.id}
                          className="rounded-xl bg-white p-3 border border-amber-200 text-xs"
                        >
                          <div className="flex justify-between font-bold text-[#182218]">
                            <span>{ev.pledge.farmerAlias}</span>
                            <span>
                              {ev.pledge.availableQuantity} {ev.pledge.unit} •{" "}
                              {ev.pledge.grade}
                            </span>
                          </div>
                          <ul className="mt-1 space-y-0.5 text-amber-900">
                            {ev.issues.map((iss, idx) => (
                              <li key={idx} className="flex items-start gap-1">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                <span>
                                  <strong>{iss.code}:</strong> {iss.message}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
      </section>

      {/* Active Pledges Table */}
      {pledges.length > 0 && (
        <section id="pledges" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-[#153F18]">
            Submitted Pledges ({pledges.length})
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#ECE7DA] text-xs font-bold text-[#5A665A]">
                  <th scope="col" className="py-2 pr-3">Farmer</th>
                  <th scope="col" className="py-2 px-3">Produce</th>
                  <th scope="col" className="py-2 px-3">Available / Allocated</th>
                  <th scope="col" className="py-2 px-3">Status</th>
                  <th scope="col" className="py-2 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE2]">
                {pledges.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-semibold">{p.farmerAlias}</td>
                    <td className="py-2.5 px-3">
                      {p.commodityId} ({p.variety}, {p.grade})
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {p.availableQuantity} / {p.allocatedQuantity} {p.unit}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-xs font-bold text-[#153F18]">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right space-x-2">
                      {p.status === "submitted" && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/fpo/pledges/${p.id}/decision`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ decision: "accepted" }),
                              });
                              if (res.ok) {
                                setFeedback(`Approved pledge ${p.id}.`);
                                await loadWorkspace();
                              }
                            }}
                            className="min-h-[36px] rounded-lg bg-[#1B5E20] px-3 text-xs font-semibold text-white hover:bg-[#144718]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/fpo/pledges/${p.id}/decision`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  decision: "rejected",
                                  reason: "Quality or schedule incompatible",
                                }),
                              });
                              if (res.ok) {
                                setFeedback(`Rejected pledge ${p.id}.`);
                                await loadWorkspace();
                              }
                            }}
                            className="min-h-[36px] rounded-lg border border-amber-400 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-50"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {p.allocatedQuantity === 0 && p.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => void handleCancelPledge(p.id)}
                          className="min-h-[36px] rounded-lg border border-red-300 px-3 text-xs font-semibold text-red-900 hover:bg-red-50"
                        >
                          {t.forms.cancel}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Registered / Participating FPO Members */}
      <section id="members" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
        <h3 className="text-lg font-extrabold text-[#153F18]">
          FPO Participating Members ({members.length})
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {members.map((m) => (
            <div
              key={m.uid}
              className="rounded-2xl border border-[#ECE7DA] bg-[#FAF8F3] p-3.5 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-[#153F18]">{m.displayName}</p>
                <span className="rounded-full bg-[#EBF3EB] px-2 py-0.5 text-[10px] font-bold text-[#153F18]">
                  Active
                </span>
              </div>
              <p className="text-xs text-[#4B574B]">
                {m.district ?? "Maharashtra"} • {m.pledgeCount} pledge(s)
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Reports & Analytics */}
      <section id="reports" className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-lg font-extrabold text-[#153F18]">
          <TrendingUp className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
          <span>FPO Reports &amp; Analytics</span>
        </h3>
        <p className="mt-1 text-xs text-[#4B574B]">
          Lot readiness, pooled vs target quantities, and farmer contribution metrics computed from actual FPO records.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#ECE7DA] text-xs font-bold text-[#5A665A]">
                <th scope="col" className="py-2 pr-3">Collective Lot</th>
                <th scope="col" className="py-2 px-3">Commodity &amp; Variety</th>
                <th scope="col" className="py-2 px-3">Pooled / Target</th>
                <th scope="col" className="py-2 px-3">Readiness</th>
                <th scope="col" className="py-2 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE2]">
              {lots.map(({ lot, readiness }) => (
                <tr key={`rep-${lot.id}`}>
                  <td className="py-2.5 pr-3 font-semibold text-[#153F18]">{lot.title}</td>
                  <td className="py-2.5 px-3">{lot.commodityId} ({lot.variety})</td>
                  <td className="py-2.5 px-3 tabular-nums">
                    {readiness.pooledQuantityQuintal} / {readiness.targetQuantityQuintal} qtl
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">{readiness.readinessPercent}%</td>
                  <td className="py-2.5 pl-3 text-right">
                    <span className="rounded-full bg-[#EBF3EB] px-2.5 py-0.5 text-xs font-bold text-[#153F18]">
                      {lot.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
    </RolePageGuard>
  );
}
