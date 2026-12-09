"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Scale, Wallet } from "lucide-react";
import { formatINR } from "@/domain/money";
import { ORDER_TRANSITIONS } from "@/domain/orders";
import type {
  OrderEvent,
  OrderStatus,
  SalesOrder,
  SettlementEntry,
  WeighmentRecord,
} from "@/domain/types";
import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { SignInPromptCard } from "@/components/auth/SignInPromptCard";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { useRealtimeRefresh } from "@/lib/realtime/useRealtimeUpdates";

export default function OrdersPage() {
  const { t, actor, firebaseConfigured, switchDemoRole } = useAppContext();
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [events, setEvents] = useState<OrderEvent[]>([]);
  const [weighments, setWeighments] = useState<WeighmentRecord[]>([]);
  const [settlements, setSettlements] = useState<SettlementEntry[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Settlement input
  const [pooledCostsRupees, setPooledCostsRupees] = useState(3000);
  const [deductionRupees, setDeductionRupees] = useState(500);
  const [paymentRef, setPaymentRef] = useState("DEMO-UTR-9910");

  const loadOrders = useCallback(async () => {
    if (firebaseConfigured && !actor) {
      return;
    }
    setError(null);
    const res = await fetch("/api/fpo/orders", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        orders: SalesOrder[];
        events: OrderEvent[];
        weighments: WeighmentRecord[];
        settlements: SettlementEntry[];
      };
      setOrders(data.orders);
      setEvents(data.events);
      setWeighments(data.weighments);
      setSettlements(data.settlements);
    }
  }, [firebaseConfigured, actor]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useRealtimeRefresh(loadOrders);

  const handleAdvanceStatus = async (orderId: string, toStatus: OrderStatus) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/fpo/orders/${orderId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toStatus,
        note: `FPO recorded transition to ${toStatus}.`,
        evidenceReference: `DOC-${Date.now().toString().slice(-4)}`,
      }),
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Transition rejected.");
      return;
    }
    setFeedback(`Order ${orderId} transitioned to ${toStatus}.`);
    await loadOrders();
  };

  const handleReconcileSettlement = async (orderId: string) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/fpo/orders/${orderId}/settlements`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        pooledCostsRupees,
        buyerDeductions:
          deductionRupees > 0
            ? [{ label: "Moisture / sorting adjustment", amountRupees: deductionRupees }]
            : [],
        paymentStatus: "recorded_paid",
        paymentReference: paymentRef,
      }),
    });
    const data = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(data.error?.message ?? "Settlement reconciliation failed.");
      return;
    }
    setFeedback(`Settlement ledger reconciled for ${orderId} (informational record).`);
    await loadOrders();
  };

  const eventsByOrder = useMemo(() => {
    const map = new Map<string, OrderEvent[]>();
    for (const e of events) {
      const arr = map.get(e.salesOrderId);
      if (arr) arr.push(e);
      else map.set(e.salesOrderId, [e]);
    }
    return map;
  }, [events]);

  const weighmentsByOrder = useMemo(() => {
    const map = new Map<string, WeighmentRecord[]>();
    for (const w of weighments) {
      const arr = map.get(w.salesOrderId);
      if (arr) arr.push(w);
      else map.set(w.salesOrderId, [w]);
    }
    return map;
  }, [weighments]);

  const settlementsByOrder = useMemo(() => {
    const map = new Map<string, SettlementEntry[]>();
    for (const s of settlements) {
      const arr = map.get(s.salesOrderId);
      if (arr) arr.push(s);
      else map.set(s.salesOrderId, [s]);
    }
    return map;
  }, [settlements]);

  return (
    <RolePageGuard allowedRoles={["farmer", "fpo_manager", "buyer", "admin"]}>
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#153F18]">
            {t.nav.orders}
          </h2>
          <p className="mt-1 text-sm text-[#4B574B]">
            Append-only order trail, actual weighment slips, and informational
            farmer-level settlement reconciliation.
          </p>
        </div>

        {actor?.isDemoSession && (
          <div className="flex gap-2">
            {(["farmer", "fpo_manager"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => void switchDemoRole(r)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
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

      <SignInPromptCard featureName="Orders, Weighments & Settlements" />

      {orders.map((ord) => {
        const ordEvents = eventsByOrder.get(ord.id) ?? [];
        const ordWeighments = weighmentsByOrder.get(ord.id) ?? [];
        const ordSettlements = settlementsByOrder.get(ord.id) ?? [];
        const nextAllowed = ORDER_TRANSITIONS[ord.status] ?? [];
        const isFpo = actor?.role === "fpo_manager" || actor?.role === "admin";

  return (
          <section
            key={ord.id}
            className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[#1B5E20]" aria-hidden="true" />
                  <h3 className="text-lg font-extrabold text-[#153F18]">
                    {ord.lotTitle}
                  </h3>
                  <span className="rounded-full bg-[#EBF3EB] px-3 py-0.5 text-xs font-bold text-[#153F18]">
                    {t.orderStatus[ord.status]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4B574B]">
                  Order ID: {ord.id} • Buyer: {ord.buyerName} • Accepted:{" "}
                  {ord.acceptedQuantity} {ord.unit} @{" "}
                  {formatINR(ord.acceptedPricePaise)}/{ord.unit}
                </p>
              </div>

              {isFpo && nextAllowed.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {nextAllowed
                    .filter((s) => s !== "cancelled" && s !== "disputed")
                    .slice(0, 2)
                    .map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() => void handleAdvanceStatus(ord.id, nextSt)}
                        className="min-h-[40px] rounded-xl bg-[#1B5E20] px-3.5 text-xs font-bold text-white hover:bg-[#144718]"
                      >
                        Mark {t.orderStatus[nextSt]}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Append-Only Event Trail */}
            <div className="border-t border-[#ECE7DA] pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#5A665A]">
                Append-Only Event History ({ordEvents.length})
              </h4>
              <ol className="mt-2 space-y-2">
                {ordEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start gap-2.5 rounded-xl bg-[#FAF8F3] p-3 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#1B5E20] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-[#153F18]">
                        {t.orderStatus[ev.toStatus]} — {ev.actorName}
                      </p>
                      <p className="text-[#4B574B]">{ev.eventNote}</p>
                      <p className="text-[11px] text-[#4B574B]">
                        {ev.createdAt}
                        {ev.evidenceReference ? ` • Ref: ${ev.evidenceReference}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Weighments */}
            <div id="weighment" className="border-t border-[#ECE7DA] pt-4 space-y-3">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#5A665A]">
                <Scale className="h-4 w-4" aria-hidden="true" />
                <span>Actual Weighbridge Slips ({ordWeighments.length})</span>
              </h4>
              {ordWeighments.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ordWeighments.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl border border-[#ECE7DA] p-3 text-xs"
                    >
                      <p className="font-bold">{w.farmerAlias}</p>
                      <p className="text-[#4B574B]">
                        Gross: {w.grossQuantityQuintal} qtl • Tare:{" "}
                        {w.tareQuantityQuintal} qtl •{" "}
                        <strong>Net: {w.netQuantityQuintal} qtl</strong> (
                        {w.gradeResult})
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {isFpo && ordWeighments.length === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE5DC] bg-[#F7FAF7] p-3 text-xs">
                  <span className="text-[#4B574B]">
                    Record actual weighbridge slip before final settlement.
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      setError(null);
                      const res = await fetch(`/api/fpo/orders/${ord.id}/weighments`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          records: [
                            {
                              pledgeId: "plg-demo-01",
                              farmerUserId: "demo-farmer-1",
                              farmerAlias: "Ramesh Patil",
                              grossQuantityQuintal: ord.acceptedQuantity + 1,
                              tareQuantityQuintal: 1,
                              gradeResult: ord.gradeSummary || "Grade A",
                            },
                          ],
                        }),
                      });
                      if (res.ok) {
                        setFeedback(`Weighment slip recorded for order ${ord.id}.`);
                        await loadOrders();
                      } else {
                        const d = (await res.json()) as { error?: { message?: string } };
                        setError(d.error?.message ?? "Failed to record weighment.");
                      }
                    }}
                    className="min-h-[38px] rounded-xl bg-[#1B5E20] px-3 font-bold text-white hover:bg-[#144718]"
                  >
                    Record Weighbridge Slip
                  </button>
                </div>
              )}
            </div>

            {/* Settlement Reconciliation */}
            <div className="border-t border-[#ECE7DA] pt-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#5A665A]">
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <span>Farmer-Level Settlement Ledger (Informational Only)</span>
              </h4>

              {ordSettlements.length > 0 ? (
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#ECE7DA] text-[#5A665A]">
                        <th scope="col" className="py-2 pr-3">Farmer</th>
                        <th scope="col" className="py-2 px-3 text-right">Weighed Net</th>
                        <th scope="col" className="py-2 px-3 text-right">Gross</th>
                        <th scope="col" className="py-2 px-3 text-right">Allocated Costs &amp; Deductions</th>
                        <th scope="col" className="py-2 pl-3 text-right">Net Payable</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EDE2]">
                      {ordSettlements.map((s) => {
                        const dedTotal = s.deductions.reduce(
                          (acc, d) => acc + d.amountPaise,
                          0
                        );

  return (
                          <tr key={s.id}>
                            <td className="py-2 pr-3 font-semibold">{s.farmerAlias}</td>
                            <td className="py-2 px-3 text-right tabular-nums">
                              {s.weighedNetQuintal} qtl
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums">
                              {formatINR(s.grossAmountPaise)}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums text-[#6B5A3E]">
                              −{formatINR(s.allocatedCostsPaise + dedTotal)}
                            </td>
                            <td className="py-2 pl-3 text-right font-extrabold text-[#1B5E20] tabular-nums">
                              {formatINR(s.netPayablePaise)}
                              <span className="block text-[10px] font-normal text-[#5A665A]">
                                {s.paymentReference ?? s.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : isFpo ? (
                <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl border border-[#DCE5DC] bg-[#F7FAF7] p-4 sm:grid-cols-4 items-end">
                  <div>
                    <label htmlFor={`pool-${ord.id}`} className="block text-xs font-semibold">
                      Pooled FPO Costs (₹)
                    </label>
                    <input
                      id={`pool-${ord.id}`}
                      type="number"
                      min="0"
                      value={pooledCostsRupees}
                      onChange={(e) => setPooledCostsRupees(Number(e.target.value))}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ded-${ord.id}`} className="block text-xs font-semibold">
                      Buyer Deductions (₹)
                    </label>
                    <input
                      id={`ded-${ord.id}`}
                      type="number"
                      min="0"
                      value={deductionRupees}
                      onChange={(e) => setDeductionRupees(Number(e.target.value))}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ref-${ord.id}`} className="block text-xs font-semibold">
                      Informational UTR Ref
                    </label>
                    <input
                      id={`ref-${ord.id}`}
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleReconcileSettlement(ord.id)}
                    className="min-h-[44px] rounded-xl bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
                  >
                    Reconcile Settlement
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#4B574B]">
                  Settlement pending FPO weighment &amp; reconciliation.
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
    </RolePageGuard>
  );
}
