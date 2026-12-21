import { NextRequest } from "next/server";
import { z } from "zod";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, ok } from "@/lib/utils/api-response";
import { duplicateStrategySchema } from "@/modules/imports/import.schemas";
import { commitExcelUploadV1 } from "@/modules/excel-import/excel-import.service";

const commitBodySchema = z.object({
  duplicateStrategy: duplicateStrategySchema.optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; uploadId: string }> }
) {
  try {
    const { storeId, uploadId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.EXCEL_UPLOAD,
    });

    let duplicateStrategy: z.infer<typeof duplicateStrategySchema> | undefined;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.toLowerCase().includes("application/json")) {
      const rawBody = await request.text();
      if (rawBody.trim()) {
        let jsonBody: unknown;
        try {
          jsonBody = JSON.parse(rawBody);
        } catch {
          throw ApiError.badRequest("Invalid JSON request body.");
        }
        const parsed = commitBodySchema.parse(jsonBody);
        duplicateStrategy = parsed.duplicateStrategy;
      }
    }

    const result = await commitExcelUploadV1({
      ctx,
      uploadId: uuidSchema.parse(uploadId),
      duplicateStrategy,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
