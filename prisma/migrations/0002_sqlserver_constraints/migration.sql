-- SQL Server specific data-integrity constraints & filtered unique index
-- Note: SQL Server treats multiple NULLs as duplicates in a plain UNIQUE index,
-- so we use a filtered unique index for optional medicineCode per store.
-- QUOTED_IDENTIFIER and ANSI_NULLS must be ON for filtered indexes (e.g. via sqlcmd).
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

CREATE UNIQUE INDEX [UX_store_medicines_store_code]
ON [dbo].[store_medicines] ([storeId], [medicineCode])
WHERE [medicineCode] IS NOT NULL;

ALTER TABLE [dbo].[users]
ADD CONSTRAINT [CK_users_role] CHECK ([role] IN (N'SUPER_ADMIN', N'STORE_ADMIN'));

ALTER TABLE [dbo].[store_medicines]
ADD CONSTRAINT [CK_store_medicines_stockQty] CHECK ([stockQty] >= 0),
    CONSTRAINT [CK_store_medicines_lowStockThreshold] CHECK ([lowStockThreshold] >= 0),
    CONSTRAINT [CK_store_medicines_mrp] CHECK ([mrp] IS NULL OR [mrp] >= 0),
    CONSTRAINT [CK_store_medicines_sellingPrice] CHECK ([sellingPrice] IS NULL OR [sellingPrice] >= 0);

ALTER TABLE [dbo].[import_batches]
ADD CONSTRAINT [CK_import_batches_mode] CHECK ([importMode] IN (N'UPSERT', N'REPLACE_STOCK')),
    CONSTRAINT [CK_import_batches_status] CHECK ([status] IN (N'PREVIEW', N'PROCESSING', N'COMPLETED', N'PARTIAL', N'FAILED'));
