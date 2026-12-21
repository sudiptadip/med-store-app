-- ============================================================================
-- Migration 04: DB-Backed Revocable Sessions + Explicit Staff Permissions
-- Target: MedStorePlatformDb (localhost\SQLEXPRESS)
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

-- 1. DB-backed revocable session table (stores SHA-256 token hash only)
IF OBJECT_ID(N'dbo.UserSessions', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[UserSessions] (
        [SessionId]  UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_UserSessions_Id] DEFAULT NEWSEQUENTIALID(),
        [UserId]     UNIQUEIDENTIFIER NOT NULL,
        [TokenHash]  CHAR(64)         NOT NULL,
        [IpAddress]  NVARCHAR(64)     NULL,
        [UserAgent]  NVARCHAR(500)    NULL,
        [ExpiresAt]  DATETIME2(3)     NOT NULL,
        [RevokedAt]  DATETIME2(3)     NULL,
        [LastSeenAt] DATETIME2(3)     NOT NULL CONSTRAINT [DF_UserSessions_LastSeen] DEFAULT SYSUTCDATETIME(),
        [CreatedAt]  DATETIME2(3)     NOT NULL CONSTRAINT [DF_UserSessions_CreatedAt] DEFAULT SYSUTCDATETIME(),

        CONSTRAINT [PK_UserSessions] PRIMARY KEY CLUSTERED ([SessionId]),
        CONSTRAINT [UQ_UserSessions_TokenHash] UNIQUE NONCLUSTERED ([TokenHash]),
        CONSTRAINT [FK_UserSessions_User] FOREIGN KEY ([UserId])
            REFERENCES [dbo].[Users]([UserId]) ON DELETE CASCADE ON UPDATE NO ACTION
    );

    CREATE NONCLUSTERED INDEX [IX_UserSessions_User_Active]
        ON [dbo].[UserSessions]([UserId], [ExpiresAt])
        WHERE [RevokedAt] IS NULL;
END

-- 2. Explicit store-level permission flags on StoreUsers
-- Allows Store Staff to have explicit opt-in permissions granted by Store Admin / Super Admin.
IF COL_LENGTH(N'dbo.StoreUsers', N'CanUpdateStock') IS NULL
    ALTER TABLE [dbo].[StoreUsers]
        ADD [CanUpdateStock] BIT NOT NULL CONSTRAINT [DF_StoreUsers_CanUpdateStock] DEFAULT (1);

IF COL_LENGTH(N'dbo.StoreUsers', N'CanUploadExcel') IS NULL
    ALTER TABLE [dbo].[StoreUsers]
        ADD [CanUploadExcel] BIT NOT NULL CONSTRAINT [DF_StoreUsers_CanUploadExcel] DEFAULT (0);

IF COL_LENGTH(N'dbo.StoreUsers', N'CanManageSettings') IS NULL
    ALTER TABLE [dbo].[StoreUsers]
        ADD [CanManageSettings] BIT NOT NULL CONSTRAINT [DF_StoreUsers_CanManageSettings] DEFAULT (0);

IF COL_LENGTH(N'dbo.StoreUsers', N'CanManageUsers') IS NULL
    ALTER TABLE [dbo].[StoreUsers]
        ADD [CanManageUsers] BIT NOT NULL CONSTRAINT [DF_StoreUsers_CanManageUsers] DEFAULT (0);

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
GO

-- Ensure existing OWNER / STORE_ADMIN rows have full store permissions
UPDATE [dbo].[StoreUsers]
SET [CanUpdateStock] = 1,
    [CanUploadExcel] = 1,
    [CanManageSettings] = 1,
    [CanManageUsers] = 1
WHERE [StaffDesignation] IN (N'OWNER', N'STORE_ADMIN') OR [IsPrimaryAdmin] = 1;
GO
