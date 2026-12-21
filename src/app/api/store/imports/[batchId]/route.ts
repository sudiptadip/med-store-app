import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { getImportBatchDetail } from "@/modules/imports/import.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const ctx = await requireStoreAdminApi();
    const { batchId } = await context.params;
    const detail = await getImportBatchDetail(ctx, batchId);
    return NextResponse.json({ data: detail });
  } catch (error) {
    return toErrorResponse(error);
  }
}
