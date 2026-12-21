"use server";

import { revalidatePath, updateTag } from "next/cache";
import { toActionError, type ActionResult } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { storeCacheTag } from "@/modules/stores/store.service";
import type { StoreMedicineDTO } from "@/types";
import { medicineSchema, type MedicineInput } from "./medicine.schemas";
import {
  createStoreMedicine,
  deleteStoreMedicine,
  toggleMedicineAvailability,
  updateStoreMedicine,
} from "./medicine.service";

export async function createMedicineAction(
  raw: MedicineInput
): Promise<ActionResult<StoreMedicineDTO>> {
  try {
    const ctx = await requireStoreAdminApi();
    const parsed = medicineSchema.parse(raw);
    const created = await createStoreMedicine(ctx, parsed);
    revalidatePath("/store");
    revalidatePath("/store/inventory");
    updateTag(storeCacheTag(ctx.storeSlug));
    return { ok: true, data: created, message: "Medicine added to inventory." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateMedicineAction(
  medicineId: string,
  raw: MedicineInput
): Promise<ActionResult<StoreMedicineDTO>> {
  try {
    const ctx = await requireStoreAdminApi();
    const parsed = medicineSchema.parse(raw);
    const updated = await updateStoreMedicine(ctx, medicineId, parsed);
    revalidatePath("/store");
    revalidatePath("/store/inventory");
    revalidatePath(`/store/inventory/${medicineId}`);
    updateTag(storeCacheTag(ctx.storeSlug));
    return { ok: true, data: updated, message: "Medicine updated." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function toggleMedicineAvailabilityAction(
  medicineId: string,
  isAvailable: boolean
): Promise<ActionResult<{ id: string; isAvailable: boolean }>> {
  try {
    const ctx = await requireStoreAdminApi();
    const result = await toggleMedicineAvailability(ctx, medicineId, isAvailable);
    revalidatePath("/store");
    revalidatePath("/store/inventory");
    updateTag(storeCacheTag(ctx.storeSlug));
    return {
      ok: true,
      data: result,
      message: isAvailable ? "Marked available." : "Marked out of stock.",
    };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteMedicineAction(
  medicineId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireStoreAdminApi();
    const result = await deleteStoreMedicine(ctx, medicineId);
    revalidatePath("/store");
    revalidatePath("/store/inventory");
    updateTag(storeCacheTag(ctx.storeSlug));
    return { ok: true, data: result, message: "Medicine removed from inventory." };
  } catch (error) {
    return toActionError(error);
  }
}
