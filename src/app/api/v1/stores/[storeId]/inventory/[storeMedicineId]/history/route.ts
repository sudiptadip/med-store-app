import { NextRequest } from "next/server";
import { requireStoreAccess } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { getInventoryHistoryV1 } from "@/modules/inventory/inventory.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; storeMedicineId: string }> }
) {
  try {
    const { storeId, storeMedicineId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.INVENTORY_READ,
    });
    const result = await getInventoryHistoryV1(ctx, uuidSchema.parse(storeMedicineId));
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
