-- ============================================================================
-- Migration 09: Compliance disclosure, Registered Pharmacist details/photo,
-- Drug Licences table, Customer Feedback/Complaints table, and PTR pricing.
-- Idempotent: safe to re-run multiple times.
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

-- 1. MedicalStores: store type, district, firm/premises disclosure, pharmacist info & photo
IF COL_LENGTH(N'dbo.MedicalStores', N'StoreType') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [StoreType] NVARCHAR(100) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'District') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [District] NVARCHAR(80) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'FirmName') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [FirmName] NVARCHAR(150) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'LicensedPremises') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [LicensedPremises] NVARCHAR(350) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'DisclosureAuthority') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [DisclosureAuthority] NVARCHAR(200) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistName') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistName] NVARCHAR(120) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistQualification') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistQualification] NVARCHAR(80) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistRegNo') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistRegNo] NVARCHAR(80) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistCouncil') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistCouncil] NVARCHAR(150) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistDutyHours') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistDutyHours] NVARCHAR(100) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'PharmacistPhotoUrl') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [PharmacistPhotoUrl] NVARCHAR(500) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'LastStockPublishedAt') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [LastStockPublishedAt] DATETIME2(3) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'StockWeekOf') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [StockWeekOf] DATE NULL;

-- 2. StoreMedicines: add PTR (Price to Retailer / purchase rate)
IF COL_LENGTH(N'dbo.StoreMedicines', N'PTR') IS NULL
    ALTER TABLE [dbo].[StoreMedicines] ADD [PTR] DECIMAL(12, 2) NULL;

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE name = N'CK_StoreMedicines_PTR'
      AND parent_object_id = OBJECT_ID(N'dbo.StoreMedicines')
)
    EXEC(N'ALTER TABLE [dbo].[StoreMedicines] ADD CONSTRAINT [CK_StoreMedicines_PTR] CHECK ([PTR] IS NULL OR [PTR] >= 0);');

-- 3. StoreLicences table (supports Form 20, Form 21, 20B, 21B etc. per store)
IF OBJECT_ID(N'dbo.StoreLicences', N'U') IS NULL
CREATE TABLE [dbo].[StoreLicences] (
    [LicenceId]     UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_StoreLicences_Id] DEFAULT NEWSEQUENTIALID(),
    [StoreId]       UNIQUEIDENTIFIER NOT NULL,
    [LicenceNumber] NVARCHAR(80)     NOT NULL,
    [FormType]      NVARCHAR(40)     NOT NULL,
    [LicenceHolder] NVARCHAR(150)    NOT NULL,
    [ValidFrom]     DATE             NULL,
    [ValidUntil]    DATE             NULL,
    [Status]        NVARCHAR(30)     NOT NULL CONSTRAINT [DF_StoreLicences_Status] DEFAULT (N'Active'),
    [CreatedAt]     DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreLicences_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]     DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreLicences_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_StoreLicences] PRIMARY KEY CLUSTERED ([LicenceId]),
    CONSTRAINT [UQ_StoreLicences_Store_Number] UNIQUE NONCLUSTERED ([StoreId], [LicenceNumber]),
    CONSTRAINT [FK_StoreLicences_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE CASCADE ON UPDATE NO ACTION
);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_StoreLicences_StoreId'
      AND object_id = OBJECT_ID(N'dbo.StoreLicences')
)
    CREATE NONCLUSTERED INDEX [IX_StoreLicences_StoreId]
        ON [dbo].[StoreLicences]([StoreId], [FormType]);

-- 4. StoreComplaintsFeedback table (backs footer Feedback & Register a complaint links)
IF OBJECT_ID(N'dbo.StoreComplaintsFeedback', N'U') IS NULL
CREATE TABLE [dbo].[StoreComplaintsFeedback] (
    [SubmissionId]   UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_StoreFeedback_Id] DEFAULT NEWSEQUENTIALID(),
    [StoreId]        UNIQUEIDENTIFIER NOT NULL,
    [SubmissionType] NVARCHAR(30)     NOT NULL,
    [CustomerName]   NVARCHAR(120)    NOT NULL,
    [Phone]          NVARCHAR(30)     NULL,
    [Email]          NVARCHAR(160)    NULL,
    [Subject]        NVARCHAR(150)    NULL,
    [Message]        NVARCHAR(1000)   NOT NULL,
    [Status]         NVARCHAR(30)     NOT NULL CONSTRAINT [DF_StoreFeedback_Status] DEFAULT (N'OPEN'),
    [CreatedAt]      DATETIME2(3)     NOT NULL CONSTRAINT [DF_StoreFeedback_CreatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [PK_StoreComplaintsFeedback] PRIMARY KEY CLUSTERED ([SubmissionId]),
    CONSTRAINT [CK_StoreFeedback_Type] CHECK ([SubmissionType] IN (N'FEEDBACK', N'COMPLAINT')),
    CONSTRAINT [CK_StoreFeedback_Status] CHECK ([Status] IN (N'OPEN', N'IN_REVIEW', N'RESOLVED', N'CLOSED')),
    CONSTRAINT [FK_StoreFeedback_Store] FOREIGN KEY ([StoreId])
        REFERENCES [dbo].[MedicalStores]([StoreId]) ON DELETE CASCADE ON UPDATE NO ACTION
);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_StoreFeedback_Store_Created'
      AND object_id = OBJECT_ID(N'dbo.StoreComplaintsFeedback')
)
    CREATE NONCLUSTERED INDEX [IX_StoreFeedback_Store_Created]
        ON [dbo].[StoreComplaintsFeedback]([StoreId], [CreatedAt] DESC);

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
GO
