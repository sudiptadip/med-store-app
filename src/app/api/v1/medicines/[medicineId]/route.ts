import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireAuth,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { updateMedicineV1Schema } from "@/modules/medicines/medicines-v1.schemas";
import {
  getMedicineByIdV1,
  softDeleteMedicineV1,
  updateMedicineV1,
} from "@/modules/medicines/medicines-v1.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ medicineId: string }> }
) {
  try {
    const actor = await requireAuth(request);
    const { medicineId } = await context.params;
    return ok(await getMedicineByIdV1(uuidSchema.parse(medicineId), actor));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ medicineId: string }> }
) {
  try {
    const actor = await requireSuperAdmin(request);
    const { medicineId } = await context.params;
    const input = updateMedicineV1Schema.parse(await parseJsonBody(request));
    const updated = await updateMedicineV1({
      actor,
      medicineId: uuidSchema.parse(medicineId),
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ medicineId: string }> }
) {
  try {
    const actor = await requireSuperAdmin(request);
    const { medicineId } = await context.params;
    const result = await softDeleteMedicineV1({
      actor,
      medicineId: uuidSchema.parse(medicineId),
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
