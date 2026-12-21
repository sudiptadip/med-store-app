import "server-only";
import crypto from "crypto";
import { executeQuery, queryMany, queryOne, sql } from "@/lib/db/mssql";
import { createAccessToken, verifyAccessToken } from "./crypto";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Creates a cryptographically signed token AND persists its SHA-256 hash in dbo.UserSessions
 * so logout, password resets, and store suspensions revoke access immediately server-side.
 */
export async function createUserSession(params: {
  userId: string;
  email: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ sessionId: string; token: string; expiresAt: string }> {
  const { token, expiresAt } = createAccessToken(params.userId, params.email);
  const tokenHash = hashSessionToken(token);
  const expiresDate = new Date(Date.now() + SESSION_TTL_MS);

  const row = await queryOne<{ SessionId: string }>(
    `INSERT INTO [dbo].[UserSessions]
       ([UserId], [TokenHash], [IpAddress], [UserAgent], [ExpiresAt])
     OUTPUT INSERTED.[SessionId]
     VALUES (@userId, @tokenHash, @ip, @ua, @expiresAt)`,
    [
      { name: "userId", type: sql.UniqueIdentifier, value: params.userId },
      { name: "tokenHash", type: sql.Char(64), value: tokenHash },
      { name: "ip", type: sql.NVarChar(64), value: params.ipAddress ?? null },
      { name: "ua", type: sql.NVarChar(500), value: params.userAgent ?? null },
      { name: "expiresAt", type: sql.DateTime2(3), value: expiresDate },
    ]
  );

  return {
    sessionId: row!.SessionId,
    token,
    expiresAt,
  };
}

/**
 * Verifies BOTH the HMAC signature/expiry AND that the session row in dbo.UserSessions
 * exists, is not revoked, and has not expired.
 */
export async function verifyUserSessionToken(rawToken: string): Promise<{
  sessionId: string;
  userId: string;
  email: string;
} | null> {
  const payload = verifyAccessToken(rawToken);
  if (!payload) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await queryOne<{ SessionId: string; UserId: string; ExpiresAt: Date; RevokedAt: Date | null }>(
    `SELECT [SessionId], [UserId], [ExpiresAt], [RevokedAt]
     FROM [dbo].[UserSessions]
     WHERE [TokenHash] = @tokenHash`,
    [{ name: "tokenHash", type: sql.Char(64), value: tokenHash }]
  );

  if (!session || session.RevokedAt !== null) return null;
  if (session.ExpiresAt.getTime() <= Date.now()) return null;
  if (session.UserId.toLowerCase() !== payload.sub.toLowerCase()) return null;

  // Opportunistic sliding activity timestamp (fire-and-forget)
  void executeQuery(
    `UPDATE [dbo].[UserSessions] SET [LastSeenAt] = SYSUTCDATETIME() WHERE [SessionId] = @sid`,
    [{ name: "sid", type: sql.UniqueIdentifier, value: session.SessionId }]
  ).catch(() => {});

  return {
    sessionId: session.SessionId,
    userId: session.UserId,
    email: payload.email,
  };
}

export async function revokeSessionByToken(rawToken: string): Promise<boolean> {
  const tokenHash = hashSessionToken(rawToken);
  const result = await executeQuery(
    `UPDATE [dbo].[UserSessions]
     SET [RevokedAt] = SYSUTCDATETIME()
     WHERE [TokenHash] = @tokenHash AND [RevokedAt] IS NULL`,
    [{ name: "tokenHash", type: sql.Char(64), value: tokenHash }]
  );
  return (result.rowsAffected?.[0] ?? 0) > 0;
}

export async function revokeAllUserSessions(
  userId: string,
  exceptSessionId?: string | null
): Promise<number> {
  const result = await executeQuery(
    exceptSessionId
      ? `UPDATE [dbo].[UserSessions]
         SET [RevokedAt] = SYSUTCDATETIME()
         WHERE [UserId] = @userId AND [SessionId] <> @exceptId AND [RevokedAt] IS NULL`
      : `UPDATE [dbo].[UserSessions]
         SET [RevokedAt] = SYSUTCDATETIME()
         WHERE [UserId] = @userId AND [RevokedAt] IS NULL`,
    exceptSessionId
      ? [
          { name: "userId", type: sql.UniqueIdentifier, value: userId },
          { name: "exceptId", type: sql.UniqueIdentifier, value: exceptSessionId },
        ]
      : [{ name: "userId", type: sql.UniqueIdentifier, value: userId }]
  );
  return result.rowsAffected?.[0] ?? 0;
}

export async function revokeStoreUsersSessions(storeId: string): Promise<number> {
  const result = await executeQuery(
    `UPDATE s
     SET s.[RevokedAt] = SYSUTCDATETIME()
     FROM [dbo].[UserSessions] s
     INNER JOIN [dbo].[StoreUsers] su ON su.[UserId] = s.[UserId]
     WHERE su.[StoreId] = @storeId
       AND s.[RevokedAt] IS NULL
       AND NOT EXISTS (
         SELECT 1 FROM [dbo].[UserRoles] ur
         INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
         WHERE ur.[UserId] = s.[UserId] AND r.[RoleCode] = N'SUPER_ADMIN'
       )`,
    [{ name: "storeId", type: sql.UniqueIdentifier, value: storeId }]
  );
  return result.rowsAffected?.[0] ?? 0;
}

export async function listActiveUserSessions(userId: string, currentSessionId?: string | null) {
  const rows = await queryMany<{
    SessionId: string;
    IpAddress: string | null;
    UserAgent: string | null;
    ExpiresAt: Date;
    LastSeenAt: Date;
    CreatedAt: Date;
  }>(
    `SELECT [SessionId], [IpAddress], [UserAgent], [ExpiresAt], [LastSeenAt], [CreatedAt]
     FROM [dbo].[UserSessions]
     WHERE [UserId] = @userId AND [RevokedAt] IS NULL AND [ExpiresAt] > SYSUTCDATETIME()
     ORDER BY [LastSeenAt] DESC`,
    [{ name: "userId", type: sql.UniqueIdentifier, value: userId }]
  );

  return rows.map((row) => ({
    sessionId: row.SessionId,
    ipAddress: row.IpAddress,
    userAgent: row.UserAgent,
    expiresAt: row.ExpiresAt,
    lastSeenAt: row.LastSeenAt,
    createdAt: row.CreatedAt,
    isCurrent: currentSessionId
      ? row.SessionId.toLowerCase() === currentSessionId.toLowerCase()
      : false,
  }));
}
