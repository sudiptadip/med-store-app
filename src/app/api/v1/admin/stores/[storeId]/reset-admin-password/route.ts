import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getPrimaryRole,
  getUserAgentFromRequest,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { generateTempPassword, hashPasswordV1 } from "@/lib/auth/crypto";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { executeQuery, queryOne, sql } from "@/lib/db/mssql";
import { uuidSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, ok } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const actor = await requireSuperAdmin(request);
    const { storeId } = await context.params;
    const validStoreId = uuidSchema.parse(storeId);

    const primaryAdmin = await queryOne<{
      UserId: string;
      Email: string;
      FullName: string;
      StoreName: string;
    }>(
      `SELECT TOP 1 u.[UserId], u.[Email], u.[FullName], s.[StoreName]
       FROM [dbo].[StoreUsers] su
       INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
       INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = su.[StoreId]
       WHERE su.[StoreId] = @storeId
         AND su.[IsPrimaryAdmin] = 1
         AND u.[DeletedAt] IS NULL
         AND s.[DeletedAt] IS NULL`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: validStoreId }]
    );

    if (!primaryAdmin) {
      throw ApiError.notFound("Primary store admin not found for this store.");
    }

    const tempPassword = generateTempPassword(12);
    const passwordHash = await hashPasswordV1(tempPassword);

    await executeQuery(
      `UPDATE [dbo].[Users]
       SET [PasswordHash] = @hash, [MustChangePassword] = 1, [UpdatedAt] = SYSUTCDATETIME()
       WHERE [UserId] = @userId`,
      [
        { name: "hash", type: sql.NVarChar(500), value: passwordHash },
        { name: "userId", type: sql.UniqueIdentifier, value: primaryAdmin.UserId },
      ]
    );

    const revokedSessions = await revokeAllUserSessions(primaryAdmin.UserId);

    await recordAuditLog({
      storeId: validStoreId,
      actorUserId: actor.userId,
      actorRoleCode: getPrimaryRole(actor),
      action: "STORE_ADMIN_PASSWORD_RESET",
      entityType: "Users",
      entityId: primaryAdmin.UserId,
      newValues: {
        email: primaryAdmin.Email,
        revokedSessions,
        mustChangePassword: true,
      },
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });

    return ok({
      storeId: validStoreId,
      storeName: primaryAdmin.StoreName,
      adminUserId: primaryAdmin.UserId,
      adminEmail: primaryAdmin.Email,
      temporaryPassword: tempPassword,
      mustChangePassword: true,
      revokedSessions,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
