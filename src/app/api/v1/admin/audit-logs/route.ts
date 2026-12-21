import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { handleApiError, paginated } from "@/lib/utils/api-response";
import { auditLogQuerySchema } from "@/modules/stores/stores-v1.schemas";
import { queryAuditLogs } from "@/modules/audit/audit-log.service";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const sp = request.nextUrl.searchParams;
    const query = auditLogQuerySchema.parse({
      storeId: sp.get("storeId") || undefined,
      actorUserId: sp.get("actorUserId") || undefined,
      action: sp.get("action") || undefined,
      entityType: sp.get("entityType") || undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 25,
    });
    const { items, total } = await queryAuditLogs(query);
    return paginated(items, { page: query.page, pageSize: query.pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}
