"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { getVerifiedUser, requireStoreAdminApi, requireSuperAdminApi } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/audit.service";
import {
  changePasswordSchema,
  createStoreSchema,
  updateStoreSchema,
  updateStoreSettingsSchema,
  type ChangePasswordInput,
  type CreateStoreInput,
  type UpdateStoreInput,
  type UpdateStoreSettingsInput,
} from "./store.schemas";
import {
  createStoreWithAdmin,
  resetStoreAdminPassword,
  storeCacheTag,
  toggleStoreActiveStatus,
  updateStoreForAdmin,
  updateStoreSettingsForTenant,
} from "./store.service";

export async function createStoreAction(
  raw: CreateStoreInput
): Promise<
  ActionResult<{
    storeId: string;
    name: string;
    slug: string;
    adminEmail: string;
    temporaryPassword: string;
  }>
> {
  try {
    const ctx = await requireSuperAdminApi();
    const parsed = createStoreSchema.parse(raw);
    const result = await createStoreWithAdmin(ctx, parsed);
    revalidatePath("/admin");
    revalidatePath("/admin/stores");
    updateTag(storeCacheTag(result.slug));
    return { ok: true, data: result, message: "Medical store registered successfully." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateStoreAction(
  storeId: string,
  raw: UpdateStoreInput
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const ctx = await requireSuperAdminApi();
    const parsed = updateStoreSchema.parse(raw);
    const result = await updateStoreForAdmin(ctx, storeId, parsed);
    revalidatePath("/admin");
    revalidatePath("/admin/stores");
    revalidatePath(`/admin/stores/${storeId}`);
    updateTag(storeCacheTag(result.oldSlug));
    updateTag(storeCacheTag(result.newSlug));
    return { ok: true, data: { id: result.id, slug: result.newSlug }, message: "Store updated." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function toggleStoreStatusAction(
  storeId: string,
  isActive: boolean
): Promise<ActionResult<{ isActive: boolean }>> {
  try {
    const ctx = await requireSuperAdminApi();
    const result = await toggleStoreActiveStatus(ctx, storeId, isActive);
    revalidatePath("/admin");
    revalidatePath("/admin/stores");
    revalidatePath(`/admin/stores/${storeId}`);
    updateTag(storeCacheTag(result.slug));
    return {
      ok: true,
      data: { isActive: result.isActive },
      message: isActive ? "Store activated." : "Store suspended and active sessions revoked.",
    };
  } catch (error) {
    return toActionError(error);
  }
}

export async function resetStorePasswordAction(
  storeId: string
): Promise<ActionResult<{ adminEmail: string; temporaryPassword: string }>> {
  try {
    const ctx = await requireSuperAdminApi();
    const result = await resetStoreAdminPassword(ctx, storeId);
    revalidatePath(`/admin/stores/${storeId}`);
    return {
      ok: true,
      data: result,
      message: "Temporary password generated. Share it securely with the store admin.",
    };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateStoreSettingsAction(
  raw: UpdateStoreSettingsInput
): Promise<ActionResult<{ slug: string }>> {
  try {
    const ctx = await requireStoreAdminApi();
    const parsed = updateStoreSettingsSchema.parse(raw);
    const result = await updateStoreSettingsForTenant(ctx, parsed);
    revalidatePath("/store");
    revalidatePath("/store/settings");
    updateTag(storeCacheTag(result.slug));
    return { ok: true, data: { slug: result.slug }, message: "Store settings saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function changeOwnPasswordAction(
  raw: ChangePasswordInput
): Promise<ActionResult<{ role: "SUPER_ADMIN" | "STORE_ADMIN" }>> {
  try {
    const user = await getVerifiedUser();
    if (!user) throw AppError.unauthenticated();

    const parsed = changePasswordSchema.parse(raw);
    const reqHeaders = await headers();

    try {
      await auth.api.changePassword({
        headers: reqHeaders,
        body: {
          currentPassword: parsed.currentPassword,
          newPassword: parsed.newPassword,
          revokeOtherSessions: true,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Current password is incorrect.";
      throw AppError.badRequest(msg, { currentPassword: [msg] });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { mustChangePassword: false },
    });

    await writeAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      storeId: user.storeId,
      action: "PASSWORD_CHANGED",
      entityType: "User",
      entityId: user.id,
    });

    return { ok: true, data: { role: user.role }, message: "Password updated successfully." };
  } catch (error) {
    return toActionError(error);
  }
}
