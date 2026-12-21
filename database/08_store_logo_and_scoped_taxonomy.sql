SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

-- 1. Shop Logo URL on MedicalStores
IF COL_LENGTH(N'dbo.MedicalStores', N'LogoUrl') IS NULL
BEGIN
    ALTER TABLE [dbo].[MedicalStores]
    ADD [LogoUrl] NVARCHAR(500) NULL;
END
GO

-- 2. Franchise/Store-scoped MedicineCategories (StoreId NULL = global, non-NULL = private to that store)
IF COL_LENGTH(N'dbo.MedicineCategories', N'StoreId') IS NULL
BEGIN
    ALTER TABLE [dbo].[MedicineCategories]
    ADD [StoreId] UNIQUEIDENTIFIER NULL;

    ALTER TABLE [dbo].[MedicineCategories]
    ADD CONSTRAINT [FK_MedicineCategories_Store]
        FOREIGN KEY ([StoreId]) REFERENCES [dbo].[MedicalStores]([StoreId])
        ON DELETE NO ACTION ON UPDATE NO ACTION;
END
GO

IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_MedicineCategories_Name' AND parent_object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    ALTER TABLE [dbo].[MedicineCategories] DROP CONSTRAINT [UQ_MedicineCategories_Name];
IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_MedicineCategories_Slug' AND parent_object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    ALTER TABLE [dbo].[MedicineCategories] DROP CONSTRAINT [UQ_MedicineCategories_Slug];
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCategories_Global_Name' AND object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCategories_Global_Name]
        ON [dbo].[MedicineCategories]([CategoryName]) WHERE [StoreId] IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCategories_Global_Slug' AND object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCategories_Global_Slug]
        ON [dbo].[MedicineCategories]([Slug]) WHERE [StoreId] IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCategories_Store_Name' AND object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCategories_Store_Name]
        ON [dbo].[MedicineCategories]([StoreId], [CategoryName]) WHERE [StoreId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCategories_Store_Slug' AND object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCategories_Store_Slug]
        ON [dbo].[MedicineCategories]([StoreId], [Slug]) WHERE [StoreId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicineCategories_StoreId' AND object_id = OBJECT_ID(N'dbo.MedicineCategories'))
    CREATE NONCLUSTERED INDEX [IX_MedicineCategories_StoreId]
        ON [dbo].[MedicineCategories]([StoreId], [IsActive]) INCLUDE ([CategoryName], [Slug]);
GO

-- 3. Franchise/Store-scoped MedicineCompanies (StoreId NULL = global, non-NULL = private to that store)
IF COL_LENGTH(N'dbo.MedicineCompanies', N'StoreId') IS NULL
BEGIN
    ALTER TABLE [dbo].[MedicineCompanies]
    ADD [StoreId] UNIQUEIDENTIFIER NULL;

    ALTER TABLE [dbo].[MedicineCompanies]
    ADD CONSTRAINT [FK_MedicineCompanies_Store]
        FOREIGN KEY ([StoreId]) REFERENCES [dbo].[MedicalStores]([StoreId])
        ON DELETE NO ACTION ON UPDATE NO ACTION;
END
GO

IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_MedicineCompanies_Name' AND parent_object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    ALTER TABLE [dbo].[MedicineCompanies] DROP CONSTRAINT [UQ_MedicineCompanies_Name];
IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = N'UQ_MedicineCompanies_Slug' AND parent_object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    ALTER TABLE [dbo].[MedicineCompanies] DROP CONSTRAINT [UQ_MedicineCompanies_Slug];
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCompanies_Global_Name' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCompanies_Global_Name]
        ON [dbo].[MedicineCompanies]([CompanyName]) WHERE [StoreId] IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCompanies_Global_Slug' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCompanies_Global_Slug]
        ON [dbo].[MedicineCompanies]([Slug]) WHERE [StoreId] IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCompanies_Store_Name' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCompanies_Store_Name]
        ON [dbo].[MedicineCompanies]([StoreId], [CompanyName]) WHERE [StoreId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicineCompanies_Store_Slug' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicineCompanies_Store_Slug]
        ON [dbo].[MedicineCompanies]([StoreId], [Slug]) WHERE [StoreId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicineCompanies_StoreId' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
    CREATE NONCLUSTERED INDEX [IX_MedicineCompanies_StoreId]
        ON [dbo].[MedicineCompanies]([StoreId], [IsActive]) INCLUDE ([CompanyName], [Slug]);
GO
