import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { medicineQuerySchema } from "@/modules/medicines/medicine.schemas";
import { listStoreMedicines } from "@/modules/medicines/medicine.service";

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireStoreAdminApi();
    const sp = request.nextUrl.searchParams;
    const query = medicineQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      availability: sp.get("availability") ?? "all",
      sort: sp.get("sort") ?? "updated_desc",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const result = await listStoreMedicines(ctx, query);
    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
