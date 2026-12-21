import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { paginationQuerySchema, uuidSchema } from "@/lib/validations/common";
import { checkRateLimit } from "@/lib/rate-limit";
import { ApiError, created, handleApiError, paginated } from "@/lib/utils/api-response";
import {
  getMaxExcelFileBytes,
  getMaxExcelFileSizeMb,
  importModeSchema,
} from "@/modules/imports/import.schemas";
import {
  createExcelPreviewV1,
  listExcelUploadsV1,
} from "@/modules/excel-import/excel-import.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId));
    const sp = request.nextUrl.searchParams;
    const paging = paginationQuerySchema.parse({
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const { items, total } = await listExcelUploadsV1(ctx, paging.page, paging.pageSize);
    return paginated(items, { page: paging.page, pageSize: paging.pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.EXCEL_UPLOAD,
    });
    const rl = checkRateLimit(`v1-excel:${ctx.storeId}`, 10, 60_000);
    if (!rl.allowed) {
      throw ApiError.rateLimited("Too many upload attempts. Please wait a minute.");
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      throw ApiError.badRequest("Request must be multipart/form-data containing an .xlsx 'file'.");
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw ApiError.badRequest("Attach an .xlsx file under the 'file' form field.");
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      throw ApiError.badRequest("Only .xlsx Excel files are supported.");
    }
    if (file.size === 0) throw ApiError.badRequest("Uploaded file is empty.");

    const maxBytes = getMaxExcelFileBytes();
    const maxMb = getMaxExcelFileSizeMb();
    if (file.size > maxBytes) {
      throw ApiError.tooLarge(`Max file size is ${maxMb} MB.`);
    }

    const importMode = importModeSchema.parse(formData.get("importMode") || "UPSERT");
    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await createExcelPreviewV1({
      ctx,
      fileName: file.name,
      fileSizeBytes: file.size,
      buffer,
      importMode,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return created(result);
  } catch (error) {
    return handleApiError(error);
  }
}
