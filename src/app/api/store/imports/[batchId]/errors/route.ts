import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { getImportBatchDetail } from "@/modules/imports/import.service";
import { generateErrorReportBuffer } from "@/modules/imports/excel-template";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const ctx = await requireStoreAdminApi();
    const { batchId } = await context.params;
    const detail = await getImportBatchDetail(ctx, batchId);
    const buffer = await generateErrorReportBuffer(detail.rowErrors);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="import-errors-${batchId.slice(0, 8)}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
