import { NextRequest } from "next/server";
import { queryMany, queryOne, sql, type SqlParam } from "@/lib/db/mssql";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { escapeLikePattern, paginationQuerySchema, uuidSchema } from "@/lib/validations/common";
import { handleApiError, paginated } from "@/lib/utils/api-response";

const querySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  storeId: uuidSchema.optional(),
  role: z.enum(["all", "STORE_ADMIN", "STORE_STAFF"]).default("all"),
});

import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const sp = request.nextUrl.searchParams;
    const query = querySchema.parse({
      q: sp.get("q") || undefined,
      storeId: sp.get("storeId") || undefined,
      role: sp.get("role") || "all",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });

    const where: string[] = ["u.[DeletedAt] IS NULL", "s.[DeletedAt] IS NULL"];
    const params: SqlParam[] = [];

    if (query.storeId) {
      where.push("su.[StoreId] = @storeId");
      params.push({ name: "storeId", type: sql.UniqueIdentifier, value: query.storeId });
    }
    if (query.role !== "all") {
      where.push(
        `EXISTS (SELECT 1 FROM [dbo].[UserRoles] ur INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId] WHERE ur.[UserId] = u.[UserId] AND r.[RoleCode] = @role)`
      );
      params.push({ name: "role", type: sql.NVarChar(50), value: query.role });
    }
    if (query.q) {
      where.push(`(u.[FullName] LIKE @q ESCAPE '\\' OR u.[Email] LIKE @q ESCAPE '\\' OR s.[StoreName] LIKE @q ESCAPE '\\')`);
      params.push({ name: "q", type: sql.NVarChar(120), value: `%${escapeLikePattern(query.q)}%` });
    }

    const whereSql = where.join(" AND ");
    const offset = (query.page - 1) * query.pageSize;

    const countRow = await queryOne<{ Total: number }>(
      `SELECT COUNT_BIG(1) AS Total
       FROM [dbo].[StoreUsers] su
       INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
       INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = su.[StoreId]
       WHERE ${whereSql}`,
      params
    );

    const items = await queryMany(
      `SELECT
         su.[StoreUserId], su.[StoreId], s.[StoreName], s.[Slug] AS [StoreSlug],
         su.[UserId], u.[FullName], u.[Email], u.[Phone],
         su.[StaffDesignation], su.[IsPrimaryAdmin], su.[IsActive] AS [MembershipActive],
         su.[CanUpdateStock], su.[CanUploadExcel], su.[CanManageSettings], su.[CanManageUsers],
         u.[MustChangePassword], u.[LastLoginAt], su.[JoinedAt],
         (SELECT TOP 1 r.[RoleCode] FROM [dbo].[UserRoles] ur INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId] WHERE ur.[UserId] = u.[UserId] ORDER BY CASE r.[RoleCode] WHEN N'SUPER_ADMIN' THEN 1 WHEN N'STORE_ADMIN' THEN 2 ELSE 3 END) AS [RoleCode]
       FROM [dbo].[StoreUsers] su
       INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
       INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = su.[StoreId]
       WHERE ${whereSql}
       ORDER BY s.[StoreName] ASC, su.[IsPrimaryAdmin] DESC, u.[FullName] ASC
       OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
      [
        ...params,
        { name: "offset", type: sql.Int, value: offset },
        { name: "pageSize", type: sql.Int, value: query.pageSize },
      ]
    );

    return paginated(items, { page: query.page, pageSize: query.pageSize, total: Number(countRow?.Total ?? 0) });
  } catch (error) {
    return handleApiError(error);
  }
}
