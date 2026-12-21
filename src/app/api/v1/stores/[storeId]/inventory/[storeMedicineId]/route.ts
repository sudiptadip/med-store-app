import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { updateInventoryItemSchema } from "@/modules/inventory/inventory.schemas";
import {
  deleteInventoryItemV1,
  getInventoryItemV1,
  updateInventoryItemV1,
} from "@/modules/inventory/inventory.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; storeMedicineId: string }> }
) {
  try {
    const { storeId, storeMedicineId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId));
    return ok(await getInventoryItemV1(ctx, uuidSchema.parse(storeMedicineId)));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; storeMedicineId: string }> }
) {
  try {
    const { storeId, storeMedicineId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.INVENTORY_UPDATE_STOCK,
    });
    const input = updateInventoryItemSchema.parse(await parseJsonBody(request));
    return ok(
      await updateInventoryItemV1({
        ctx,
        storeMedicineId: uuidSchema.parse(storeMedicineId),
        input,
        ipAddress: getClientIpFromRequest(request),
        userAgent: getUserAgentFromRequest(request),
      })
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; storeMedicineId: string }> }
) {
  try {
    const { storeId, storeMedicineId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.INVENTORY_DELETE,
    });
    return ok(
      await deleteInventoryItemV1({
        ctx,
        storeMedicineId: uuidSchema.parse(storeMedicineId),
        ipAddress: getClientIpFromRequest(request),
        userAgent: getUserAgentFromRequest(request),
      })
    );
  } catch (error) {
    return handleApiError(error);
  }
}
