import { NextRequest, NextResponse } from "next/server";
import { AppError, toErrorResponse } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { publicMedicineQuerySchema } from "@/modules/medicines/medicine.schemas";
import { searchPublicStoreMedicines } from "@/modules/medicines/medicine.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(request.headers);
    const { slug } = await context.params;
    const rl = checkRateLimit(`pub-search:${slug}:${ip}`, 90, 60_000);
    if (!rl.allowed) {
      throw AppError.rateLimited("Too many search requests. Please wait a moment.");
    }

    const sp = request.nextUrl.searchParams;
    const query = publicMedicineQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      inStockOnly: sp.get("inStockOnly") ?? undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });

    const result = await searchPublicStoreMedicines(slug, query);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
