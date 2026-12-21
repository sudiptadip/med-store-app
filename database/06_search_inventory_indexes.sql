SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

-- Covering index for company-name search
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MedicineCompanies_CompanyName' AND object_id = OBJECT_ID(N'dbo.MedicineCompanies'))
CREATE NONCLUSTERED INDEX [IX_MedicineCompanies_CompanyName]
    ON [dbo].[MedicineCompanies]([CompanyName])
    WHERE [IsActive] = 1;
GO

-- Covering indexes for fast brand & generic medicine search without key lookups
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Medicines_BrandName_Cover' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE NONCLUSTERED INDEX [IX_Medicines_BrandName_Cover]
    ON [dbo].[Medicines]([BrandName])
    INCLUDE ([GenericName], [CategoryId], [CompanyId], [Strength], [DosageForm], [PackSize], [RequiresPrescription])
    WHERE [IsActive] = 1;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Medicines_GenericName_Cover' AND object_id = OBJECT_ID(N'dbo.Medicines'))
CREATE NONCLUSTERED INDEX [IX_Medicines_GenericName_Cover]
    ON [dbo].[Medicines]([GenericName])
    INCLUDE ([BrandName], [CategoryId], [CompanyId], [Strength], [DosageForm], [PackSize], [RequiresPrescription])
    WHERE [IsActive] = 1;
GO

-- Store-scoped inventory sort by UpdatedAt DESC (eliminates sort operator on default inventory view & recent updates)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_Store_UpdatedAt' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_Store_UpdatedAt]
    ON [dbo].[StoreMedicines]([StoreId], [UpdatedAt] DESC)
    INCLUDE ([MedicineId], [BatchNumber], [ExpiryDate], [Quantity], [LowStockThreshold], [MRP], [SellingPrice], [IsAvailable])
    WHERE [IsActive] = 1;
GO

-- Store-scoped active batch lookup (batch-wise inventory tracking & Excel duplicate detection)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_Store_BatchNorm' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_Store_BatchNorm]
    ON [dbo].[StoreMedicines]([StoreId], [BatchNumberNorm])
    INCLUDE ([MedicineId], [Quantity], [MRP], [SellingPrice], [ExpiryDate], [IsAvailable])
    WHERE [IsActive] = 1;
GO

-- Fast low-stock alert scans per store
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StoreMedicines_Store_LowStock' AND object_id = OBJECT_ID(N'dbo.StoreMedicines'))
CREATE NONCLUSTERED INDEX [IX_StoreMedicines_Store_LowStock]
    ON [dbo].[StoreMedicines]([StoreId], [Quantity], [LowStockThreshold])
    INCLUDE ([MedicineId], [BatchNumber], [ExpiryDate])
    WHERE [IsActive] = 1 AND [IsAvailable] = 1 AND [Quantity] > 0;
GO

-- Fast store-scoped stock update history lookup in AuditLogs
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_Store_Entity_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
CREATE NONCLUSTERED INDEX [IX_AuditLogs_Store_Entity_CreatedAt]
    ON [dbo].[AuditLogs]([StoreId], [EntityType], [EntityId], [CreatedAt] DESC);
GO

-- Ensure non-negative stock constraint exists
IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.StoreMedicines')
      AND name = N'CK_StoreMedicines_Quantity_NonNegative'
)
AND NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.StoreMedicines')
      AND definition LIKE N'%Quantity%>=(0)%'
)
BEGIN
    ALTER TABLE [dbo].[StoreMedicines]
    ADD CONSTRAINT [CK_StoreMedicines_Quantity_NonNegative] CHECK ([Quantity] >= 0);
END
GO
