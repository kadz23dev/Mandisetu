import { NextResponse } from "next/server";
import { z } from "zod";
import { getMarketPricesWithFreshness } from "@/lib/market-data/adapter";
import { zodValidationError } from "@/lib/security/api-response";
import { listCommodities } from "@/lib/store/repository";

const MarketsQuerySchema = z.object({
  commodityId: z.string().max(60).optional(),
  district: z.string().max(80).optional(),
  grade: z.string().max(40).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = MarketsQuerySchema.safeParse({
    commodityId: searchParams.get("commodityId") || undefined,
    district: searchParams.get("district") || undefined,
    grade: searchParams.get("grade") || undefined,
    page: searchParams.get("page") || undefined,
    pageSize: searchParams.get("pageSize") || undefined,
  });

  if (!parsed.success) {
    return zodValidationError(parsed.error.issues);
  }

  const { commodityId, district, grade, page, pageSize } = parsed.data;

  const [feed, commodities] = await Promise.all([
    getMarketPricesWithFreshness({ commodityId, district, grade }),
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
