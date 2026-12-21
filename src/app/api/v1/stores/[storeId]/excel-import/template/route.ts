import { NextRequest, NextResponse } from "next/server";
import { requireStoreAccess } from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError } from "@/lib/utils/api-response";
import { generateImportTemplateBuffer } from "@/modules/imports/excel-template";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    await requireStoreAccess(request, uuidSchema.parse(storeId));
    const buffer = await generateImportTemplateBuffer();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="medverify-inventory-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
