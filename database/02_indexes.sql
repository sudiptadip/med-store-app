SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MedicalStores_LicenseNumber' AND object_id = OBJECT_ID(N'dbo.MedicalStores'))
CREATE UNIQUE NONCLUSTERED INDEX [UX_MedicalStores_LicenseNumber]
    ON [dbo].[MedicalStores]([LicenseNumber])
    WHERE [LicenseNumber] IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Medicines_Barcode' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE UNIQUE NONCLUSTERED INDEX [UX_Medicines_Barcode]
    ON [dbo].[Medicines]([Barcode])
    WHERE [Barcode] IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_StoreMedicines_Store_Sku' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE UNIQUE NONCLUSTERED INDEX [UX_StoreMedicines_Store_Sku]
    ON [dbo].[StoreMedicines]([StoreId], [StoreSku])
    WHERE [StoreSku] IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_StoreUsers_SinglePrimaryAdmin' AND object_id = OBJECT_ID(N'dbo.StoreUsers'))
CREATE UNIQUE NONCLUSTERED INDEX [UX_StoreUsers_SinglePrimaryAdmin]
    ON [dbo].[StoreUsers]([StoreId])
    WHERE [IsPrimaryAdmin] = 1 AND [IsActive] = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_Active' AND object_id = OBJECT_ID(N'dbo.Users'))
CREATE NONCLUSTERED INDEX [IX_Users_Active]
    ON [dbo].[Users]([IsActive]) WHERE [DeletedAt] IS NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserRoles_RoleId' AND object_id = OBJECT_ID(N'dbo.UserRoles'))
CREATE NONCLUSTERED INDEX [IX_UserRoles_RoleId]
    ON [dbo].[UserRoles]([RoleId], [UserId]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicalStores_Active_Public' AND object_id = OBJECT_ID(N'dbo.MedicalStores'))
CREATE NONCLUSTERED INDEX [IX_MedicalStores_Active_Public]
    ON [dbo].[MedicalStores]([IsActive], [IsPublicVisible], [City])
    INCLUDE ([StoreName], [Slug], [Phone], [OpeningHours]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreUsers_User_Active' AND object_id = OBJECT_ID(N'dbo.StoreUsers'))
CREATE NONCLUSTERED INDEX [IX_StoreUsers_User_Active]
    ON [dbo].[StoreUsers]([UserId], [IsActive])
    INCLUDE ([StoreId], [StaffDesignation], [IsPrimaryAdmin]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Medicines_BrandName' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE NONCLUSTERED INDEX [IX_Medicines_BrandName]
    ON [dbo].[Medicines]([BrandName])
    WHERE [IsActive] = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Medicines_GenericName' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE NONCLUSTERED INDEX [IX_Medicines_GenericName]
    ON [dbo].[Medicines]([GenericName])
    WHERE [IsActive] = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Medicines_Category_Company' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE NONCLUSTERED INDEX [IX_Medicines_Category_Company]
    ON [dbo].[Medicines]([CategoryId], [CompanyId])
    WHERE [IsActive] = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_Store_Public' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_Store_Public]
    ON [dbo].[StoreMedicines]([StoreId], [IsActive], [IsAvailable])
    INCLUDE ([MedicineId], [Quantity], [LowStockThreshold], [MRP], [SellingPrice], [UpdatedAt]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_MedicineId' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_MedicineId]
    ON [dbo].[StoreMedicines]([MedicineId], [StoreId])
    WHERE [IsActive] = 1;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_Store_Expiry' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_Store_Expiry]
    ON [dbo].[StoreMedicines]([StoreId], [ExpiryDate])
    INCLUDE ([MedicineId], [BatchNumber], [Quantity])
    WHERE [IsActive] = 1 AND [ExpiryDate] IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicineExcelUploads_Store_CreatedAt' AND object_id = OBJECT_ID(N'dbo.MedicineExcelUploads'))
CREATE NONCLUSTERED INDEX [IX_MedicineExcelUploads_Store_CreatedAt]
    ON [dbo].[MedicineExcelUploads]([StoreId], [CreatedAt] DESC)
    INCLUDE ([FileName], [Status], [TotalRows], [InsertedCount], [UpdatedCount], [ErrorCount]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicineExcelUploadErrors_Upload_Row' AND object_id = OBJECT_ID(N'dbo.MedicineExcelUploadErrors'))
CREATE NONCLUSTERED INDEX [IX_MedicineExcelUploadErrors_Upload_Row]
    ON [dbo].[MedicineExcelUploadErrors]([UploadId], [RowNumber]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_Store_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
CREATE NONCLUSTERED INDEX [IX_AuditLogs_Store_CreatedAt]
    ON [dbo].[AuditLogs]([StoreId], [CreatedAt] DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_Actor_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
CREATE NONCLUSTERED INDEX [IX_AuditLogs_Actor_CreatedAt]
    ON [dbo].[AuditLogs]([ActorUserId], [CreatedAt] DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_Entity' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
CREATE NONCLUSTERED INDEX [IX_AuditLogs_Entity]
    ON [dbo].[AuditLogs]([EntityType], [EntityId], [CreatedAt] DESC);
GO
