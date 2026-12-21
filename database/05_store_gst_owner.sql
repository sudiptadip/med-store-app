-- Migration 05: Add OwnerName and GstNumber (optional) to dbo.MedicalStores
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

IF COL_LENGTH(N'dbo.MedicalStores', N'OwnerName') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [OwnerName] NVARCHAR(120) NULL;

IF COL_LENGTH(N'dbo.MedicalStores', N'GstNumber') IS NULL
    ALTER TABLE [dbo].[MedicalStores] ADD [GstNumber] NVARCHAR(30) NULL;
GO

UPDATE s
SET s.[OwnerName] = u.[FullName]
FROM [dbo].[MedicalStores] s
INNER JOIN [dbo].[StoreUsers] su ON su.[StoreId] = s.[StoreId] AND su.[IsPrimaryAdmin] = 1
INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
WHERE s.[OwnerName] IS NULL;
GO
