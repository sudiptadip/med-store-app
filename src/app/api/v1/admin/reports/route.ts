import { NextRequest } from "next/server";
import { queryMany } from "@/lib/db/mssql";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const [storeInventory, categoryBreakdown, uploadSummary] = await Promise.all([
      queryMany(`
        SELECT
          s.[StoreId], s.[StoreName], s.[Slug], s.[City], s.[IsActive],
          COUNT(DISTINCT CASE WHEN sm.[IsActive] = 1 THEN sm.[MedicineId] END) AS [UniqueMedicines],
          SUM(CASE WHEN sm.[IsActive] = 1 THEN 1 ELSE 0 END) AS [TotalBatches],
          SUM(CASE WHEN sm.[IsActive] = 1 AND sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 THEN 1 ELSE 0 END) AS [InStockBatches],
          SUM(CASE WHEN sm.[IsActive] = 1 AND sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 AND sm.[Quantity] <= sm.[LowStockThreshold] THEN 1 ELSE 0 END) AS [LowStockBatches],
          SUM(CASE WHEN sm.[IsActive] = 1 AND (sm.[IsAvailable] = 0 OR sm.[Quantity] = 0) THEN 1 ELSE 0 END) AS [OutOfStockBatches],
          SUM(CASE WHEN sm.[IsActive] = 1 AND sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE)) THEN 1 ELSE 0 END) AS [ExpiringIn90Days],
          (SELECT COUNT_BIG(1) FROM [dbo].[StoreUsers] su WHERE su.[StoreId] = s.[StoreId] AND su.[IsActive] = 1) AS [ActiveStaff]
        FROM [dbo].[MedicalStores] s
        LEFT JOIN [dbo].[StoreMedicines] sm ON sm.[StoreId] = s.[StoreId]
        WHERE s.[DeletedAt] IS NULL
        GROUP BY s.[StoreId], s.[StoreName], s.[Slug], s.[City], s.[IsActive]
        ORDER BY s.[StoreName] ASC
      `),
      queryMany(`
        SELECT
          ISNULL(c.[CategoryName], N'Uncategorized') AS [CategoryName],
          COUNT(DISTINCT m.[MedicineId]) AS [MedicineCount],
          COUNT(DISTINCT sm.[StoreId]) AS [StoreCount]
        FROM [dbo].[Medicines] m
        LEFT JOIN [dbo].[MedicineCategories] c ON c.[CategoryId] = m.[CategoryId]
        LEFT JOIN [dbo].[StoreMedicines] sm ON sm.[MedicineId] = m.[MedicineId] AND sm.[IsActive] = 1
        WHERE m.[IsActive] = 1
        GROUP BY ISNULL(c.[CategoryName], N'Uncategorized')
        ORDER BY [MedicineCount] DESC
      `),
      queryMany(`
        SELECT TOP 15
          u.[UploadId], s.[StoreName], usr.[FullName] AS [UploadedByName],
          u.[FileName], u.[ImportMode], u.[Status], u.[TotalRows],
          u.[InsertedCount], u.[UpdatedCount], u.[ErrorCount], u.[CreatedAt]
        FROM [dbo].[MedicineExcelUploads] u
        INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = u.[StoreId]
        INNER JOIN [dbo].[Users] usr ON usr.[UserId] = u.[UploadedByUserId]
        ORDER BY u.[CreatedAt] DESC
      `),
    ]);

    return ok({ storeInventory, categoryBreakdown, uploadSummary });
  } catch (error) {
    return handleApiError(error);
  }
}
