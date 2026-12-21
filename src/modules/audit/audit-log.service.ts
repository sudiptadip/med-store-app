import "server-only";
import { executeQuery, queryMany, queryOne, sql, type QueryExecutor, type SqlParam } from "@/lib/db/mssql";

export interface AuditEventInput {
  storeId?: string | null;
  actorUserId?: string | null;
  actorRoleCode: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function recordAuditLog(
  input: AuditEventInput,
  executor?: QueryExecutor
): Promise<void> {
  try {
    await executeQuery(
      `INSERT INTO [dbo].[AuditLogs]
        ([StoreId], [ActorUserId], [ActorRoleCode], [Action], [EntityType], [EntityId], [OldValuesJson], [NewValuesJson], [IpAddress], [UserAgent])
       VALUES
        (@storeId, @actorUserId, @actorRoleCode, @action, @entityType, @entityId, @oldValuesJson, @newValuesJson, @ipAddress, @userAgent)`,
      [
        { name: "storeId", type: sql.UniqueIdentifier, value: input.storeId ?? null },
        { name: "actorUserId", type: sql.UniqueIdentifier, value: input.actorUserId ?? null },
        { name: "actorRoleCode", type: sql.NVarChar(50), value: input.actorRoleCode },
        { name: "action", type: sql.NVarChar(80), value: input.action },
        { name: "entityType", type: sql.NVarChar(80), value: input.entityType },
        { name: "entityId", type: sql.NVarChar(64), value: input.entityId ?? null },
        {
          name: "oldValuesJson",
          type: sql.NVarChar(sql.MAX),
          value: input.oldValues ? JSON.stringify(input.oldValues) : null,
        },
        {
          name: "newValuesJson",
          type: sql.NVarChar(sql.MAX),
          value: input.newValues ? JSON.stringify(input.newValues) : null,
        },
        { name: "ipAddress", type: sql.NVarChar(64), value: input.ipAddress ?? null },
        { name: "userAgent", type: sql.NVarChar(500), value: input.userAgent ?? null },
      ],
      executor
    );
  } catch (err) {
    console.error("[AUDIT_LOG_ERROR]", err);
  }
}

export async function queryAuditLogs(params: {
  storeId?: string;
  actorUserId?: string;
  action?: string;
  entityType?: string;
  page: number;
  pageSize: number;
}) {
  const where: string[] = ["1 = 1"];
  const sqlParams: SqlParam[] = [];

  if (params.storeId) {
    where.push("a.[StoreId] = @storeId");
    sqlParams.push({ name: "storeId", type: sql.UniqueIdentifier, value: params.storeId });
  }
  if (params.actorUserId) {
    where.push("a.[ActorUserId] = @actorUserId");
    sqlParams.push({ name: "actorUserId", type: sql.UniqueIdentifier, value: params.actorUserId });
  }
  if (params.action) {
    where.push("a.[Action] LIKE @action ESCAPE '\\'");
    sqlParams.push({
      name: "action",
      type: sql.NVarChar(100),
      value: `%${params.action.replace(/([%_[\]\\])/g, "\\$1")}%`,
    });
  }
  if (params.entityType) {
    where.push("a.[EntityType] = @entityType");
    sqlParams.push({ name: "entityType", type: sql.NVarChar(80), value: params.entityType });
  }

  const whereClause = where.join(" AND ");
  const offset = (params.page - 1) * params.pageSize;

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total FROM [dbo].[AuditLogs] a WHERE ${whereClause}`,
    sqlParams
  );

  const items = await queryMany(
    `SELECT
       a.[AuditLogId], a.[StoreId], s.[StoreName], s.[Slug] AS [StoreSlug],
       a.[ActorUserId], u.[FullName] AS [ActorName], u.[Email] AS [ActorEmail],
       a.[ActorRoleCode], a.[Action], a.[EntityType], a.[EntityId],
       a.[OldValuesJson], a.[NewValuesJson], a.[IpAddress], a.[CreatedAt]
     FROM [dbo].[AuditLogs] a
     LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = a.[StoreId]
     LEFT JOIN [dbo].[Users] u ON u.[UserId] = a.[ActorUserId]
     WHERE ${whereClause}
     ORDER BY a.[CreatedAt] DESC
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
    [
      ...sqlParams,
      { name: "offset", type: sql.Int, value: offset },
      { name: "pageSize", type: sql.Int, value: params.pageSize },
    ]
  );

  return {
    items,
    total: Number(countRow?.Total ?? 0),
  };
}
