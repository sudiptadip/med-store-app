import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireSuperAdminApi } from "@/modules/auth/session";
import { adminStoreQuerySchema } from "@/modules/stores/store.schemas";
import { listStoresForAdmin } from "@/modules/stores/store.service";

export async function GET(request: NextRequest) {
  try {
    const ctx = await requireSuperAdminApi();
    const sp = request.nextUrl.searchParams;
    const query = adminStoreQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      status: sp.get("status") ?? "all",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 10,
    });
    const result = await listStoresForAdmin(ctx, query);
    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
