import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { listAllStoreMedicinesForExport } from "@/modules/medicines/medicine.service";
import { generateInventoryExportBuffer } from "@/modules/imports/excel-template";

export async function GET() {
  try {
    const ctx = await requireStoreAdminApi();
    const medicines = await listAllStoreMedicinesForExport(ctx);
    const buffer = await generateInventoryExportBuffer(medicines);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${ctx.storeSlug}-inventory.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
