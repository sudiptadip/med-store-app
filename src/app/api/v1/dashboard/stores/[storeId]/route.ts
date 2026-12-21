import { NextRequest } from "next/server";
import { queryMany, queryOne, sql } from "@/lib/db/mssql";
import { requireStoreAccess } from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId));

    const [stats, lowStockItems, expiringSoonItems, recentUploads, recentUpdates] = await Promise.all([
      queryOne(
        `SELECT
           COUNT_BIG(1) AS [TotalBatches],
           COUNT(DISTINCT [MedicineId]) AS [UniqueMedicines],
           SUM(CASE WHEN [IsAvailable] = 1 AND [Quantity] > 0 THEN 1 ELSE 0 END) AS [InStockBatches],
           SUM(CASE WHEN [IsAvailable] = 1 AND [Quantity] > 0 AND [Quantity] <= [LowStockThreshold] THEN 1 ELSE 0 END) AS [LowStockBatches],
           SUM(CASE WHEN [IsAvailable] = 0 OR [Quantity] = 0 THEN 1 ELSE 0 END) AS [OutOfStockBatches],
           SUM(CASE WHEN [ExpiryDate] IS NOT NULL AND [ExpiryDate] < CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS [ExpiredBatches],
           SUM(CASE WHEN [ExpiryDate] IS NOT NULL AND [ExpiryDate] >= CAST(SYSUTCDATETIME() AS DATE) AND [ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE)) THEN 1 ELSE 0 END) AS [ExpiringIn90Days],
           (SELECT COUNT_BIG(1) FROM [dbo].[StoreUsers] WHERE [StoreId] = @storeId AND [IsActive] = 1) AS [ActiveStaffCount]
         FROM [dbo].[StoreMedicines]
         WHERE [StoreId] = @storeId AND [IsActive] = 1`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
      ),
      queryMany(
        `SELECT TOP 10 sm.[StoreMedicineId], m.[BrandName], m.[GenericName], sm.[BatchNumber], sm.[Quantity], sm.[LowStockThreshold]
         FROM [dbo].[StoreMedicines] sm
         INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
         WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1 AND sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 AND sm.[Quantity] <= sm.[LowStockThreshold]
         ORDER BY sm.[Quantity] ASC`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
      ),
      queryMany(
        `SELECT TOP 10 sm.[StoreMedicineId], m.[BrandName], sm.[BatchNumber], sm.[ExpiryDate], sm.[Quantity]
         FROM [dbo].[StoreMedicines] sm
         INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
         WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1 AND sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE))
         ORDER BY sm.[ExpiryDate] ASC`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
      ),
      queryMany(
        `SELECT TOP 5 [UploadId], [FileName], [Status], [TotalRows], [InsertedCount], [UpdatedCount], [ErrorCount], [CreatedAt]
         FROM [dbo].[MedicineExcelUploads]
         WHERE [StoreId] = @storeId
         ORDER BY [CreatedAt] DESC`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
      ),
      queryMany(
        `SELECT TOP 8
           sm.[StoreMedicineId], m.[BrandName], m.[GenericName], sm.[BatchNumber],
           sm.[Quantity], sm.[SellingPrice], sm.[IsAvailable], sm.[UpdatedAt],
           u.[FullName] AS [UpdatedByName]
         FROM [dbo].[StoreMedicines] sm
         INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
         LEFT JOIN [dbo].[Users] u ON u.[UserId] = sm.[UpdatedByUserId]
         WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1
         ORDER BY sm.[UpdatedAt] DESC`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
      ),
    ]);

    return ok({
      store: {
        storeId: ctx.storeId,
        storeName: ctx.storeName,
        storeSlug: ctx.storeSlug,
      },
      stats,
      lowStockItems,
      expiringSoonItems,
      recentUploads,
      recentUpdates,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
