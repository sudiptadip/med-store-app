import { NextRequest } from "next/server";
import { z } from "zod";
import { queryOne, sql } from "@/lib/db/mssql";
import { hasRole, requireAuth } from "@/lib/auth/guards";
import { PERMISSIONS, resolveEffectiveStorePermissions } from "@/lib/auth/permissions";
import { optionalString, slugifyText, uuidSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";

const patchCategorySchema = z.object({
  categoryName: z.string().trim().min(2).max(100).optional(),
  description: optionalString(300),
  isActive: z.boolean().optional(),
});

async function assertCanMutateCategory(request: NextRequest, categoryId: string) {
  const actor = await requireAuth(request);
  const existing = await queryOne<{ CategoryId: string; StoreId: string | null }>(
    `SELECT [CategoryId], [StoreId] FROM [dbo].[MedicineCategories] WHERE [CategoryId] = @id`,
    [{ name: "id", type: sql.UniqueIdentifier, value: categoryId }]
  );
  if (!existing) throw ApiError.notFound("Category not found.");

  if (hasRole(actor, "SUPER_ADMIN")) return actor;

  const store = actor.stores[0];
  if (!store || !existing.StoreId || existing.StoreId.toLowerCase() !== store.storeId.toLowerCase()) {
    throw ApiError.forbidden("You can only modify categories created by your own store.");
  }
  const perms = resolveEffectiveStorePermissions({
    roles: actor.roles,
    isPrimaryAdmin: store.isPrimaryAdmin,
    staffDesignation: store.staffDesignation,
    flags: store.permissions,
  });
  if (!perms.has(PERMISSIONS.INVENTORY_CREATE)) {
    throw ApiError.forbidden("You do not have permission to modify categories.");
  }
  return actor;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ categoryId: string }> }
) {
  try {
    const id = uuidSchema.parse((await context.params).categoryId);
    const actor = await assertCanMutateCategory(request, id);
    const body = patchCategorySchema.parse(await parseJsonBody(request));

    const sets = ["[UpdatedAt] = SYSUTCDATETIME()", "[UpdatedByUserId] = @actorId"];
    const params: Array<{ name: string; type: sql.ISqlType; value: string | boolean | null }> = [
      { name: "id", type: sql.UniqueIdentifier(), value: id },
      { name: "actorId", type: sql.UniqueIdentifier(), value: actor.userId },
    ];
    if (body.categoryName !== undefined) {
      sets.push("[CategoryName] = @name", "[Slug] = @slug");
      params.push(
        { name: "name", type: sql.NVarChar(100), value: body.categoryName },
        { name: "slug", type: sql.NVarChar(100), value: slugifyText(body.categoryName, 100) }
      );
    }
    if (body.description !== undefined) {
      sets.push("[Description] = @desc");
      params.push({ name: "desc", type: sql.NVarChar(300), value: body.description });
    }
    if (body.isActive !== undefined) {
      sets.push("[IsActive] = @isActive");
      params.push({ name: "isActive", type: sql.Bit(), value: body.isActive });
    }

    const updated = await queryOne(
      `UPDATE [dbo].[MedicineCategories] SET ${sets.join(", ")} OUTPUT INSERTED.* WHERE [CategoryId] = @id`,
      params
    );
    if (!updated) throw ApiError.notFound("Category not found.");
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ categoryId: string }> }
) {
  try {
    const id = uuidSchema.parse((await context.params).categoryId);
    const actor = await assertCanMutateCategory(request, id);
    const updated = await queryOne(
      `UPDATE [dbo].[MedicineCategories]
       SET [IsActive] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT INSERTED.[CategoryId]
       WHERE [CategoryId] = @id`,
      [
        { name: "id", type: sql.UniqueIdentifier, value: id },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ]
    );
    if (!updated) throw ApiError.notFound("Category not found.");
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
