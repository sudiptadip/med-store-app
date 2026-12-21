-- ============================================================================
-- Multi-Tenant Medical Store Platform — SQL Server Schema (3NF)
-- Server : localhost\SQLEXPRESS (SQL Server 2017+ / 2025 Express)
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'MedStorePlatformDb') IS NULL
    CREATE DATABASE [MedStorePlatformDb];
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

-- 1. Roles
IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
CREATE TABLE [dbo].[Roles] (
    [RoleId]       UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Roles_RoleId] DEFAULT NEWSEQUENTIALID(),
    [RoleCode]     NVARCHAR(50)     NOT NULL,
    [RoleName]     NVARCHAR(100)    NOT NULL,
    [Description]  NVARCHAR(250)    NULL,
    [IsSystemRole] BIT              NOT NULL CONSTRAINT [DF_Roles_IsSystemRole] DEFAULT (1),
    [IsActive]     BIT              NOT NULL CONSTRAINT [DF_Roles_IsActive] DEFAULT (1),
    [CreatedAt]    DATETIME2(3)     NOT NULL CONSTRAINT [DF_Roles_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]    DATETIME2(3)     NOT NULL CONSTRAINT [DF_Roles_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_Roles] PRIMARY KEY CLUSTERED ([RoleId]),
    CONSTRAINT [UQ_Roles_RoleCode] UNIQUE NONCLUSTERED ([RoleCode])
);

-- 2. Users
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
CREATE TABLE [dbo].[Users] (
    [UserId]             UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Users_UserId] DEFAULT NEWSEQUENTIALID(),
    [FullName]           NVARCHAR(120)    NOT NULL,
    [Email]              NVARCHAR(160)    NOT NULL,
    [Phone]              NVARCHAR(30)     NULL,
    [PasswordHash]       NVARCHAR(500)    NOT NULL,
    [EmailVerified]      BIT              NOT NULL CONSTRAINT [DF_Users_EmailVerified] DEFAULT (0),
    [IsActive]           BIT              NOT NULL CONSTRAINT [DF_Users_IsActive] DEFAULT (1),
    [MustChangePassword] BIT              NOT NULL CONSTRAINT [DF_Users_MustChangePassword] DEFAULT (0),
    [LastLoginAt]        DATETIME2(3)     NULL,
    [CreatedByUserId]    UNIQUEIDENTIFIER NULL,
    [CreatedAt]          DATETIME2(3)     NOT NULL CONSTRAINT [DF_Users_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]          DATETIME2(3)     NOT NULL CONSTRAINT [DF_Users_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    [DeletedAt]          DATETIME2(3)     NULL,
    CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([UserId]),
    CONSTRAINT [UQ_Users_Email] UNIQUE NONCLUSTERED ([Email]),
    CONSTRAINT [FK_Users_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 3. UserRoles
IF OBJECT_ID(N'dbo.UserRoles', N'U') IS NULL
CREATE TABLE [dbo].[UserRoles] (
    [UserRoleId]       UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_UserRoles_UserRoleId] DEFAULT NEWSEQUENTIALID(),
    [UserId]           UNIQUEIDENTIFIER NOT NULL,
    [RoleId]           UNIQUEIDENTIFIER NOT NULL,
    [AssignedByUserId] UNIQUEIDENTIFIER NULL,
    [AssignedAt]       DATETIME2(3)     NOT NULL CONSTRAINT [DF_UserRoles_AssignedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_UserRoles] PRIMARY KEY CLUSTERED ([UserRoleId]),
    CONSTRAINT [UQ_UserRoles_User_Role] UNIQUE NONCLUSTERED ([UserId], [RoleId]),
    CONSTRAINT [FK_UserRoles_User] FOREIGN KEY ([UserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_UserRoles_Role] FOREIGN KEY ([RoleId])
        REFERENCES [dbo].[Roles]([RoleId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_UserRoles_AssignedByUser] FOREIGN KEY ([AssignedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 4. MedicalStores
IF OBJECT_ID(N'dbo.MedicalStores', N'U') IS NULL
CREATE TABLE [dbo].[MedicalStores] (
    [StoreId]              UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_MedicalStores_StoreId] DEFAULT NEWSEQUENTIALID(),
    [StoreName]            NVARCHAR(150)    NOT NULL,
    [Slug]                 NVARCHAR(80)     NOT NULL,
    [LicenseNumber]        NVARCHAR(80)     NULL,
    [Phone]                NVARCHAR(30)     NULL,
    [Email]                NVARCHAR(160)    NULL,
    [AddressLine1]         NVARCHAR(250)    NULL,
    [AddressLine2]         NVARCHAR(250)    NULL,
    [City]                 NVARCHAR(80)     NULL,
    [State]                NVARCHAR(80)     NULL,
    [PostalCode]           NVARCHAR(20)     NULL,
    [Country]              NVARCHAR(50)     NOT NULL CONSTRAINT [DF_MedicalStores_Country] DEFAULT (N'India'),
    [OpeningHours]         NVARCHAR(150)    NULL,
    [IsActive]             BIT              NOT NULL CONSTRAINT [DF_MedicalStores_IsActive] DEFAULT (1),
    [IsPublicVisible]      BIT              NOT NULL CONSTRAINT [DF_MedicalStores_IsPublicVisible] DEFAULT (1),
    [ShowPricesPublicly]   BIT              NOT NULL CONSTRAINT [DF_MedicalStores_ShowPricesPublicly] DEFAULT (1),
    [ShowExactQtyPublicly] BIT              NOT NULL CONSTRAINT [DF_MedicalStores_ShowExactQtyPublicly] DEFAULT (0),
    [CreatedByUserId]      UNIQUEIDENTIFIER NULL,
    [UpdatedByUserId]      UNIQUEIDENTIFIER NULL,
    [CreatedAt]            DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicalStores_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]            DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicalStores_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    [DeletedAt]            DATETIME2(3)     NULL,
    CONSTRAINT [PK_MedicalStores] PRIMARY KEY CLUSTERED ([StoreId]),
    CONSTRAINT [UQ_MedicalStores_Slug] UNIQUE NONCLUSTERED ([Slug]),
    CONSTRAINT [CK_MedicalStores_SlugFormat] CHECK (
        LEN([Slug]) >= 3
        AND [Slug] NOT LIKE N'%[^a-z0-9-]%'
        AND [Slug] NOT LIKE N'-%'
        AND [Slug] NOT LIKE N'%-'
        AND [Slug] NOT LIKE N'%--%'
    ),
    CONSTRAINT [FK_MedicalStores_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicalStores_UpdatedByUser] FOREIGN KEY ([UpdatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 5. StoreUsers
IF OBJECT_ID(N'dbo.StoreUsers', N'U') IS NULL
CREATE TABLE [dbo].[StoreUsers] (
    [StoreUserId]      UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_StoreUsers_StoreUserId] DEFAULT NEWSEQUENTIALID(),
    [StoreId]          UNIQUEIDENTIFIER NOT NULL,
    [UserId]           UNIQUEIDENTIFIER NOT NULL,
    [StaffDesignation] NVARCHAR(40)     NOT NULL CONSTRAINT [DF_StoreUsers_Designation] DEFAULT (N'STORE_STAFF'),
    [IsPrimaryAdmin]   BIT              NOT NULL CONSTRAINT [DF_StoreUsers_IsPrimaryAdmin] DEFAULT (0),
    [IsActive]         BIT              NOT NULL CONSTRAINT [DF_StoreUsers_IsActive] DEFAULT (1),
    [AddedByUserId]    UNIQUEIDENTIFIER NULL,
    [JoinedAt]         DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreUsers_JoinedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]        DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreUsers_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_StoreUsers] PRIMARY KEY CLUSTERED ([StoreUserId]),
    CONSTRAINT [UQ_StoreUsers_Store_User] UNIQUE NONCLUSTERED ([StoreId], [UserId]),
    CONSTRAINT [CK_StoreUsers_Designation] CHECK (
        [StaffDesignation] IN (N'OWNER', N'STORE_ADMIN', N'PHARMACIST', N'INVENTORY_CLERK', N'STORE_STAFF')
    ),
    CONSTRAINT [FK_StoreUsers_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreUsers_User] FOREIGN KEY ([UserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreUsers_AddedByUser] FOREIGN KEY ([AddedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 6. MedicineCategories
IF OBJECT_ID(N'dbo.MedicineCategories', N'U') IS NULL
CREATE TABLE [dbo].[MedicineCategories] (
    [CategoryId]       UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_MedicineCategories_Id] DEFAULT NEWSEQUENTIALID(),
    [CategoryName]     NVARCHAR(100)    NOT NULL,
    [Slug]             NVARCHAR(100)    NOT NULL,
    [Description]      NVARCHAR(300)    NULL,
    [ParentCategoryId] UNIQUEIDENTIFIER NULL,
    [IsActive]         BIT              NOT NULL CONSTRAINT [DF_MedicineCategories_IsActive] DEFAULT (1),
    [CreatedByUserId]  UNIQUEIDENTIFIER NULL,
    [UpdatedByUserId]  UNIQUEIDENTIFIER NULL,
    [CreatedAt]        DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineCategories_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]        DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineCategories_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_MedicineCategories] PRIMARY KEY CLUSTERED ([CategoryId]),
    CONSTRAINT [UQ_MedicineCategories_Name] UNIQUE NONCLUSTERED ([CategoryName]),
    CONSTRAINT [UQ_MedicineCategories_Slug] UNIQUE NONCLUSTERED ([Slug]),
    CONSTRAINT [FK_MedicineCategories_Parent] FOREIGN KEY ([ParentCategoryId])
        REFERENCES [dbo].[MedicineCategories]([CategoryId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicineCategories_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicineCategories_UpdatedByUser] FOREIGN KEY ([UpdatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 7. MedicineCompanies
IF OBJECT_ID(N'dbo.MedicineCompanies', N'U') IS NULL
CREATE TABLE [dbo].[MedicineCompanies] (
    [CompanyId]       UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_MedicineCompanies_Id] DEFAULT NEWSEQUENTIALID(),
    [CompanyName]     NVARCHAR(150)    NOT NULL,
    [Slug]            NVARCHAR(150)    NOT NULL,
    [ShortCode]       NVARCHAR(30)     NULL,
    [Country]         NVARCHAR(80)     NULL,
    [WebsiteUrl]      NVARCHAR(250)    NULL,
    [IsActive]        BIT              NOT NULL CONSTRAINT [DF_MedicineCompanies_IsActive] DEFAULT (1),
    [CreatedByUserId] UNIQUEIDENTIFIER NULL,
    [UpdatedByUserId] UNIQUEIDENTIFIER NULL,
    [CreatedAt]       DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineCompanies_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]       DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineCompanies_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_MedicineCompanies] PRIMARY KEY CLUSTERED ([CompanyId]),
    CONSTRAINT [UQ_MedicineCompanies_Name] UNIQUE NONCLUSTERED ([CompanyName]),
    CONSTRAINT [UQ_MedicineCompanies_Slug] UNIQUE NONCLUSTERED ([Slug]),
    CONSTRAINT [FK_MedicineCompanies_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicineCompanies_UpdatedByUser] FOREIGN KEY ([UpdatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 8. Medicines
IF OBJECT_ID(N'dbo.Medicines', N'U') IS NULL
CREATE TABLE [dbo].[Medicines] (
    [MedicineId]           UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Medicines_Id] DEFAULT NEWSEQUENTIALID(),
    [BrandName]            NVARCHAR(180)    NOT NULL,
    [GenericName]          NVARCHAR(220)    NOT NULL,
    [CategoryId]           UNIQUEIDENTIFIER NULL,
    [CompanyId]            UNIQUEIDENTIFIER NULL,
    [DosageForm]           NVARCHAR(60)     NULL,
    [Strength]             NVARCHAR(60)     NULL,
    [PackSize]             NVARCHAR(60)     NULL,
    [Barcode]              NVARCHAR(64)     NULL,
    [NormalizedKey]        NVARCHAR(320)    NOT NULL,
    [RequiresPrescription] BIT              NOT NULL CONSTRAINT [DF_Medicines_Rx] DEFAULT (0),
    [Description]          NVARCHAR(500)    NULL,
    [IsActive]             BIT              NOT NULL CONSTRAINT [DF_Medicines_IsActive] DEFAULT (1),
    [CreatedByUserId]      UNIQUEIDENTIFIER NULL,
    [UpdatedByUserId]      UNIQUEIDENTIFIER NULL,
    [CreatedAt]            DATETIME2(3)     NOT NULL CONSTRAINT [DF_Medicines_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]            DATETIME2(3)     NOT NULL CONSTRAINT [DF_Medicines_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_Medicines] PRIMARY KEY CLUSTERED ([MedicineId]),
    CONSTRAINT [UQ_Medicines_NormalizedKey] UNIQUE NONCLUSTERED ([NormalizedKey]),
    CONSTRAINT [FK_Medicines_Category] FOREIGN KEY ([CategoryId])
        REFERENCES [dbo].[MedicineCategories]([CategoryId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_Medicines_Company] FOREIGN KEY ([CompanyId])
        REFERENCES [dbo].[MedicineCompanies]([CompanyId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_Medicines_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_Medicines_UpdatedByUser] FOREIGN KEY ([UpdatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 9. MedicineExcelUploads
IF OBJECT_ID(N'dbo.MedicineExcelUploads', N'U') IS NULL
CREATE TABLE [dbo].[MedicineExcelUploads] (
    [UploadId]         UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Id] DEFAULT NEWSEQUENTIALID(),
    [StoreId]          UNIQUEIDENTIFIER NOT NULL,
    [UploadedByUserId] UNIQUEIDENTIFIER NOT NULL,
    [FileName]         NVARCHAR(255)    NOT NULL,
    [FileSizeBytes]    BIGINT           NOT NULL,
    [FileHashSha256]   CHAR(64)         NULL,
    [ImportMode]       NVARCHAR(32)     NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Mode] DEFAULT (N'UPSERT'),
    [Status]           NVARCHAR(32)     NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Status] DEFAULT (N'PREVIEW'),
    [TotalRows]        INT              NOT NULL CONSTRAINT [DF_MedicineExcelUploads_TotalRows] DEFAULT (0),
    [InsertedCount]    INT              NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Inserted] DEFAULT (0),
    [UpdatedCount]     INT              NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Updated] DEFAULT (0),
    [SkippedCount]     INT              NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Skipped] DEFAULT (0),
    [ErrorCount]       INT              NOT NULL CONSTRAINT [DF_MedicineExcelUploads_Errors] DEFAULT (0),
    [SummaryJson]      NVARCHAR(MAX)    NULL,
    [StartedAt]        DATETIME2(3)     NULL,
    [CompletedAt]      DATETIME2(3)     NULL,
    [CreatedAt]        DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineExcelUploads_CreatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_MedicineExcelUploads] PRIMARY KEY CLUSTERED ([UploadId]),
    CONSTRAINT [CK_MedicineExcelUploads_Size] CHECK ([FileSizeBytes] > 0),
    CONSTRAINT [CK_MedicineExcelUploads_Mode] CHECK ([ImportMode] IN (N'UPSERT', N'REPLACE_STOCK')),
    CONSTRAINT [CK_MedicineExcelUploads_Status] CHECK ([Status] IN (N'PREVIEW', N'PROCESSING', N'COMPLETED', N'PARTIAL', N'FAILED')),
    CONSTRAINT [CK_MedicineExcelUploads_Counts] CHECK (
        [TotalRows] >= 0 AND [InsertedCount] >= 0 AND [UpdatedCount] >= 0
        AND [SkippedCount] >= 0 AND [ErrorCount] >= 0
    ),
    CONSTRAINT [FK_MedicineExcelUploads_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicineExcelUploads_UploadedByUser] FOREIGN KEY ([UploadedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 10. MedicineExcelUploadErrors
IF OBJECT_ID(N'dbo.MedicineExcelUploadErrors', N'U') IS NULL
CREATE TABLE [dbo].[MedicineExcelUploadErrors] (
    [UploadErrorId] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_MedicineExcelUploadErrors_Id] DEFAULT NEWSEQUENTIALID(),
    [UploadId]      UNIQUEIDENTIFIER NOT NULL,
    [StoreId]       UNIQUEIDENTIFIER NOT NULL,
    [RowNumber]     INT              NOT NULL,
    [ColumnName]    NVARCHAR(80)     NULL,
    [ErrorCode]     NVARCHAR(60)     NOT NULL,
    [ErrorMessage]  NVARCHAR(500)    NOT NULL,
    [RawRowJson]    NVARCHAR(MAX)    NOT NULL,
    [CreatedAt]     DATETIME2(3)     NOT NULL CONSTRAINT [DF_MedicineExcelUploadErrors_CreatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_MedicineExcelUploadErrors] PRIMARY KEY CLUSTERED ([UploadErrorId]),
    CONSTRAINT [CK_MedicineExcelUploadErrors_RowNumber] CHECK ([RowNumber] >= 1),
    CONSTRAINT [FK_MedicineExcelUploadErrors_Upload] FOREIGN KEY ([UploadId])
        REFERENCES [dbo].[MedicineExcelUploads]([UploadId]) ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT [FK_MedicineExcelUploadErrors_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 11. StoreMedicines
IF OBJECT_ID(N'dbo.StoreMedicines', N'U') IS NULL
CREATE TABLE [dbo].[StoreMedicines] (
    [StoreMedicineId]   UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_StoreMedicines_Id] DEFAULT NEWSEQUENTIALID(),
    [StoreId]           UNIQUEIDENTIFIER NOT NULL,
    [MedicineId]        UNIQUEIDENTIFIER NOT NULL,
    [StoreSku]          NVARCHAR(60)     NULL,
    [BatchNumber]       NVARCHAR(60)     NULL,
    [BatchNumberNorm]   AS (ISNULL(UPPER(LTRIM(RTRIM([BatchNumber]))), N'')) PERSISTED,
    [ExpiryDate]        DATE             NULL,
    [Quantity]          INT              NOT NULL CONSTRAINT [DF_StoreMedicines_Quantity] DEFAULT (0),
    [LowStockThreshold] INT              NOT NULL CONSTRAINT [DF_StoreMedicines_Threshold] DEFAULT (10),
    [MRP]               DECIMAL(12, 2)   NULL,
    [SellingPrice]      DECIMAL(12, 2)   NULL,
    [IsAvailable]       BIT              NOT NULL CONSTRAINT [DF_StoreMedicines_IsAvailable] DEFAULT (1),
    [IsActive]          BIT              NOT NULL CONSTRAINT [DF_StoreMedicines_IsActive] DEFAULT (1),
    [RackLocation]      NVARCHAR(60)     NULL,
    [InternalNotes]     NVARCHAR(250)    NULL,
    [LastUploadId]      UNIQUEIDENTIFIER NULL,
    [CreatedByUserId]   UNIQUEIDENTIFIER NULL,
    [UpdatedByUserId]   UNIQUEIDENTIFIER NULL,
    [CreatedAt]         DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreMedicines_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]         DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreMedicines_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_StoreMedicines] PRIMARY KEY CLUSTERED ([StoreMedicineId]),
    CONSTRAINT [UQ_StoreMedicines_Store_Med_Batch] UNIQUE NONCLUSTERED ([StoreId], [MedicineId], [BatchNumberNorm]),
    CONSTRAINT [CK_StoreMedicines_Quantity] CHECK ([Quantity] >= 0),
    CONSTRAINT [CK_StoreMedicines_Threshold] CHECK ([LowStockThreshold] >= 0),
    CONSTRAINT [CK_StoreMedicines_MRP] CHECK ([MRP] IS NULL OR [MRP] >= 0),
    CONSTRAINT [CK_StoreMedicines_SellingPrice] CHECK ([SellingPrice] IS NULL OR [SellingPrice] >= 0),
    CONSTRAINT [CK_StoreMedicines_PriceVsMRP] CHECK (
        [MRP] IS NULL OR [SellingPrice] IS NULL OR [SellingPrice] <= [MRP]
    ),
    CONSTRAINT [FK_StoreMedicines_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreMedicines_Medicine] FOREIGN KEY ([MedicineId])
        REFERENCES [dbo].[Medicines]([MedicineId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreMedicines_LastUpload] FOREIGN KEY ([LastUploadId])
        REFERENCES [dbo].[MedicineExcelUploads]([UploadId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreMedicines_CreatedByUser] FOREIGN KEY ([CreatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_StoreMedicines_UpdatedByUser] FOREIGN KEY ([UpdatedByUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

-- 12. AuditLogs
IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
CREATE TABLE [dbo].[AuditLogs] (
    [AuditLogId]    UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_AuditLogs_Id] DEFAULT NEWSEQUENTIALID(),
    [StoreId]       UNIQUEIDENTIFIER NULL,
    [ActorUserId]   UNIQUEIDENTIFIER NULL,
    [ActorRoleCode] NVARCHAR(50)     NOT NULL,
    [Action]        NVARCHAR(80)     NOT NULL,
    [EntityType]    NVARCHAR(80)     NOT NULL,
    [EntityId]      NVARCHAR(64)     NULL,
    [OldValuesJson] NVARCHAR(MAX)    NULL,
    [NewValuesJson] NVARCHAR(MAX)    NULL,
    [IpAddress]     NVARCHAR(64)     NULL,
    [UserAgent]     NVARCHAR(500)    NULL,
    [CreatedAt]     DATETIME2(3)     NOT NULL CONSTRAINT [DF_AuditLogs_CreatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_AuditLogs] PRIMARY KEY CLUSTERED ([AuditLogId]),
    CONSTRAINT [FK_AuditLogs_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE NO ACTION ON UPDATE NO ACTION,
    CONSTRAINT [FK_AuditLogs_ActorUser] FOREIGN KEY ([ActorUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE NO ACTION ON UPDATE NO ACTION
);

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
GO
