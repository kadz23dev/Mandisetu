"use client";

import React from "react";
import { PackageSearch, Search } from "lucide-react";
import type { CollectiveLot } from "@/domain/types";

interface BuyerBrowseLotsProps {
  loading: boolean;
  filteredLots: CollectiveLot[];
  lotSearch: string;
  setLotSearch: (val: string) => void;
  lotCommFilter: string;
  setLotCommFilter: (val: string) => void;
  lotGradeFilter: string;
  setLotGradeFilter: (val: string) => void;
  lotMinQty: number;
  setLotMinQty: (val: number) => void;
  lotSort: "qty_desc" | "qty_asc";
  setLotSort: (val: "qty_desc" | "qty_asc") => void;
  onSelectLotForOffer: (lot: CollectiveLot) => void;
}

export function BuyerBrowseLots({
  loading,
  filteredLots,
  lotSearch,
  setLotSearch,
  lotCommFilter,
  setLotCommFilter,
  lotGradeFilter,
  setLotGradeFilter,
  lotMinQty,
  setLotMinQty,
  lotSort,
  setLotSort,
  onSelectLotForOffer,
}: BuyerBrowseLotsProps) {
  return (
    <section
      id="browse"
      className="rounded-3xl border border-[#E4DFD0] bg-white p-6 shadow-sm space-y-4"
    >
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
          <Search
            className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#5A665A]"
            aria-hidden="true"
          />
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
                <span className="text-[11px] text-[#5A665A]">Direct FPO bulk lot</span>
                <button
                  type="button"
                  onClick={() => onSelectLotForOffer(lot)}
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
  );
}
