import { NextResponse } from "next/server";
import { getMarketPricesWithFreshness } from "@/lib/market-data/adapter";
import { listCommodities } from "@/lib/store/repository";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const commodityId = searchParams.get("commodityId") || undefined;
  const district = searchParams.get("district") || undefined;
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "20")));

  const [feed, commodities] = await Promise.all([
    getMarketPricesWithFreshness({ commodityId, district }),
    listCommodities(),
  ]);

  const start = (page - 1) * pageSize;
  const paginatedRecords = feed.records.slice(start, start + pageSize);

  return NextResponse.json({
    records: paginatedRecords,
    totalCount: feed.records.length,
    page,
    pageSize,
    providerUsed: feed.providerUsed,
    notice: feed.notice,
    fetchedAt: feed.fetchedAt,
    commodities,
  });
}
