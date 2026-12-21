import { NextRequest } from "next/server";
import { requireStoreAccess } from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { getExcelUploadDetailV1 } from "@/modules/excel-import/excel-import.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; uploadId: string }> }
) {
  try {
    const { storeId, uploadId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId));
    return ok(await getExcelUploadDetailV1(ctx, uuidSchema.parse(uploadId)));
  } catch (error) {
    return handleApiError(error);
  }
}
