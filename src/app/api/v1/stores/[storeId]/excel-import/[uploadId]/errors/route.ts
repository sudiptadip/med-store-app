import { NextRequest, NextResponse } from "next/server";
import { requireStoreAccess } from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError } from "@/lib/utils/api-response";
import { getExcelUploadDetailV1 } from "@/modules/excel-import/excel-import.service";
import { generateErrorReportBuffer } from "@/modules/imports/excel-template";

interface ErrorRow {
  RowNumber: number;
  ErrorCode: string;
  ErrorMessage: string;
  RawRowJson: string | null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; uploadId: string }> }
) {
  try {
    const { storeId, uploadId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId));
    const { upload, errors } = await getExcelUploadDetailV1(ctx, uuidSchema.parse(uploadId));

    const buffer = await generateErrorReportBuffer(
      (errors as unknown as ErrorRow[]).map((e) => ({
        rowNumber: Number(e.RowNumber),
        errorCode: e.ErrorCode,
        errorMessage: e.ErrorMessage,
        rawRowJson: e.RawRowJson ?? "",
      }))
    );

    const safeName = String((upload as { FileName?: string }).FileName ?? "import")
      .replace(/\.xlsx$/i, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeName}-errors.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
