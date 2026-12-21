import { NextRequest, NextResponse } from "next/server";
import { AppError, toErrorResponse } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { importModeSchema, MAX_EXCEL_FILE_BYTES } from "@/modules/imports/import.schemas";
import { createImportPreviewBatch, listImportBatches } from "@/modules/imports/import.service";

export async function GET() {
  try {
    const ctx = await requireStoreAdminApi();
    const data = await listImportBatches(ctx);
    return NextResponse.json({ data });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireStoreAdminApi();
    const rl = checkRateLimit(`import:${ctx.storeId}`, 10, 60_000);
    if (!rl.allowed) {
      throw AppError.rateLimited("Too many upload attempts. Please wait a minute.");
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawMode = formData.get("importMode");

    if (!(file instanceof File)) {
      throw AppError.badRequest("Please select an .xlsx Excel file to upload.");
    }
    if (file.size === 0) {
      throw AppError.badRequest("The uploaded file is empty.");
    }
    if (file.size > MAX_EXCEL_FILE_BYTES) {
      throw AppError.tooLarge("Excel file must be 10 MB or smaller.");
    }

    const importMode = importModeSchema.parse(rawMode || "UPSERT");
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const preview = await createImportPreviewBatch(ctx, {
      fileName: file.name,
      fileSizeBytes: file.size,
      buffer,
      importMode,
    });

    return NextResponse.json({ data: preview }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
