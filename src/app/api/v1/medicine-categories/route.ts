import { NextRequest } from "next/server";
import { hasRole, requireAuth } from "@/lib/auth/guards";
import { PERMISSIONS, resolveEffectiveStorePermissions } from "@/lib/auth/permissions";
import { ApiError, created, handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { createCategorySchema } from "@/modules/medicines/medicines-v1.schemas";
import { createCategoryV1, listCategoriesV1 } from "@/modules/medicines/medicines-v1.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    return ok(await listCategoriesV1(actor));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");

    if (!isSuperAdmin) {
      const store = actor.stores[0];
      if (!store) throw ApiError.forbidden("Store assignment required to create categories.");
      const perms = resolveEffectiveStorePermissions({
        roles: actor.roles,
        isPrimaryAdmin: store.isPrimaryAdmin,
        staffDesignation: store.staffDesignation,
        flags: store.permissions,
      });
      if (!perms.has(PERMISSIONS.INVENTORY_CREATE)) {
        throw ApiError.forbidden("You do not have permission to create categories.");
      }
    }

    const input = createCategorySchema.parse(await parseJsonBody(request));
    return created(await createCategoryV1(actor, input));
  } catch (error) {
    return handleApiError(error);
  }
}
