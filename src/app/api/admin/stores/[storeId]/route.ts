import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireSuperAdminApi } from "@/modules/auth/session";
import { getStoreDetailForAdmin } from "@/modules/stores/store.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const ctx = await requireSuperAdminApi();
    const { storeId } = await context.params;
    const store = await getStoreDetailForAdmin(ctx, storeId);
    return NextResponse.json({ data: store });
  } catch (error) {
    return toErrorResponse(error);
  }
}
