import { NextRequest } from "next/server";
import { z } from "zod";
import { queryOne, sql } from "@/lib/db/mssql";
import { hasRole, requireAuth } from "@/lib/auth/guards";
import { PERMISSIONS, resolveEffectiveStorePermissions } from "@/lib/auth/permissions";
import { optionalString, slugifyText, uuidSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";

const patchCompanySchema = z.object({
  companyName: z.string().trim().min(2).max(150).optional(),
  shortCode: optionalString(30),
  country: optionalString(80),
  websiteUrl: optionalString(250),
  isActive: z.boolean().optional(),
});

async function assertCanMutateCompany(request: NextRequest, companyId: string) {
  const actor = await requireAuth(request);
  const existing = await queryOne<{ CompanyId: string; StoreId: string | null }>(
    `SELECT [CompanyId], [StoreId] FROM [dbo].[MedicineCompanies] WHERE [CompanyId] = @id`,
    [{ name: "id", type: sql.UniqueIdentifier, value: companyId }]
  );
  if (!existing) throw ApiError.notFound("Company not found.");

  if (hasRole(actor, "SUPER_ADMIN")) return actor;

  const store = actor.stores[0];
  if (!store || !existing.StoreId || existing.StoreId.toLowerCase() !== store.storeId.toLowerCase()) {
    throw ApiError.forbidden("You can only modify companies created by your own store.");
  }
  const perms = resolveEffectiveStorePermissions({
    roles: actor.roles,
    isPrimaryAdmin: store.isPrimaryAdmin,
    staffDesignation: store.staffDesignation,
    flags: store.permissions,
  });
  if (!perms.has(PERMISSIONS.INVENTORY_CREATE)) {
    throw ApiError.forbidden("You do not have permission to modify companies.");
  }
  return actor;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ companyId: string }> }
) {
  try {
    const id = uuidSchema.parse((await context.params).companyId);
    const actor = await assertCanMutateCompany(request, id);
    const body = patchCompanySchema.parse(await parseJsonBody(request));

    const sets = ["[UpdatedAt] = SYSUTCDATETIME()", "[UpdatedByUserId] = @actorId"];
    const params: Array<{ name: string; type: sql.ISqlType; value: string | boolean | null }> = [
      { name: "id", type: sql.UniqueIdentifier(), value: id },
      { name: "actorId", type: sql.UniqueIdentifier(), value: actor.userId },
    ];
    if (body.companyName !== undefined) {
      sets.push("[CompanyName] = @name", "[Slug] = @slug");
      params.push(
        { name: "name", type: sql.NVarChar(150), value: body.companyName },
        { name: "slug", type: sql.NVarChar(150), value: slugifyText(body.companyName, 150) }
      );
    }
    if (body.shortCode !== undefined) {
      sets.push("[ShortCode] = @shortCode");
      params.push({ name: "shortCode", type: sql.NVarChar(30), value: body.shortCode });
    }
    if (body.country !== undefined) {
      sets.push("[Country] = @country");
      params.push({ name: "country", type: sql.NVarChar(80), value: body.country });
    }
    if (body.websiteUrl !== undefined) {
      sets.push("[WebsiteUrl] = @websiteUrl");
      params.push({ name: "websiteUrl", type: sql.NVarChar(250), value: body.websiteUrl });
    }
    if (body.isActive !== undefined) {
      sets.push("[IsActive] = @isActive");
      params.push({ name: "isActive", type: sql.Bit(), value: body.isActive });
    }

    const updated = await queryOne(
      `UPDATE [dbo].[MedicineCompanies] SET ${sets.join(", ")} OUTPUT INSERTED.* WHERE [CompanyId] = @id`,
      params
    );
    if (!updated) throw ApiError.notFound("Company not found.");
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ companyId: string }> }
) {
  try {
    const id = uuidSchema.parse((await context.params).companyId);
    const actor = await assertCanMutateCompany(request, id);
    const updated = await queryOne(
      `UPDATE [dbo].[MedicineCompanies]
       SET [IsActive] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT INSERTED.[CompanyId]
       WHERE [CompanyId] = @id`,
      [
        { name: "id", type: sql.UniqueIdentifier, value: id },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ]
    );
    if (!updated) throw ApiError.notFound("Company not found.");
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
