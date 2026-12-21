import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { resolveEffectiveStorePermissions } from "@/lib/auth/permissions";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request, { allowMustChangePassword: true });
    const storesWithPermissions = actor.stores.map((s) => ({
      ...s,
      effectivePermissions: Array.from(
        resolveEffectiveStorePermissions({
          roles: actor.roles,
          isPrimaryAdmin: s.isPrimaryAdmin,
          staffDesignation: s.staffDesignation,
          flags: s.permissions,
        })
      ),
    }));
    return ok({
      user: {
        ...actor,
        stores: storesWithPermissions,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
