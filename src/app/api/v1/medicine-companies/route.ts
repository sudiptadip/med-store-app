import { NextRequest } from "next/server";
import { hasRole, requireAuth } from "@/lib/auth/guards";
import { PERMISSIONS, resolveEffectiveStorePermissions } from "@/lib/auth/permissions";
import { ApiError, created, handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { createCompanySchema } from "@/modules/medicines/medicines-v1.schemas";
import { createCompanyV1, listCompaniesV1 } from "@/modules/medicines/medicines-v1.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    return ok(await listCompaniesV1(actor));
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
      if (!store) throw ApiError.forbidden("Store assignment required to create companies.");
      const perms = resolveEffectiveStorePermissions({
        roles: actor.roles,
        isPrimaryAdmin: store.isPrimaryAdmin,
        staffDesignation: store.staffDesignation,
        flags: store.permissions,
      });
      if (!perms.has(PERMISSIONS.INVENTORY_CREATE)) {
        throw ApiError.forbidden("You do not have permission to create companies.");
      }
    }

    const input = createCompanySchema.parse(await parseJsonBody(request));
    return created(await createCompanyV1(actor, input));
  } catch (error) {
    return handleApiError(error);
  }
}
