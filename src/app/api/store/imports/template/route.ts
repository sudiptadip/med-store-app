import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { generateImportTemplateBuffer } from "@/modules/imports/excel-template";

export async function GET() {
  try {
    await requireStoreAdminApi();
    const buffer = await generateImportTemplateBuffer();

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="upgrade-pharma-inventory-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
