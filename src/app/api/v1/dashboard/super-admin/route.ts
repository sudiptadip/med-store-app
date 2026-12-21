import { NextRequest } from "next/server";
import { queryMany, queryOne } from "@/lib/db/mssql";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const [stats, recentStores, recentUploads] = await Promise.all([
      queryOne(`
        SELECT
          (SELECT COUNT_BIG(1) FROM [dbo].[MedicalStores] WHERE [DeletedAt] IS NULL) AS [TotalStores],
          (SELECT COUNT_BIG(1) FROM [dbo].[MedicalStores] WHERE [DeletedAt] IS NULL AND [IsActive] = 1) AS [ActiveStores],
          (SELECT COUNT_BIG(1) FROM [dbo].[MedicalStores] WHERE [DeletedAt] IS NULL AND [IsActive] = 0) AS [InactiveStores],
          (SELECT COUNT_BIG(1) FROM [dbo].[Users] WHERE [DeletedAt] IS NULL AND [IsActive] = 1) AS [ActiveUsers],
          (SELECT COUNT_BIG(1) FROM [dbo].[Medicines] WHERE [IsActive] = 1) AS [CatalogMedicines],
          (SELECT COUNT_BIG(1) FROM [dbo].[StoreMedicines] WHERE [IsActive] = 1) AS [TotalInventoryBatches],
          (SELECT COUNT_BIG(1) FROM [dbo].[MedicineExcelUploads]) AS [TotalExcelUploads],
          (SELECT COUNT_BIG(1) FROM [dbo].[AuditLogs] WHERE [CreatedAt] >= DATEADD(DAY, -7, SYSUTCDATETIME())) AS [AuditEventsLast7Days]
      `),
      queryMany(`
        SELECT TOP 8 s.[StoreId], s.[StoreName], s.[OwnerName], s.[Slug], s.[City], s.[State], s.[IsActive], s.[IsPublicVisible], s.[CreatedAt],
          (SELECT COUNT_BIG(1) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId] AND sm.[IsActive] = 1) AS [InventoryCount]
        FROM [dbo].[MedicalStores] s
        WHERE s.[DeletedAt] IS NULL
        ORDER BY s.[CreatedAt] DESC
      `),
      queryMany(`
        SELECT TOP 5 u.[UploadId], u.[FileName], u.[Status], u.[TotalRows], u.[ErrorCount], u.[CreatedAt], s.[StoreName]
        FROM [dbo].[MedicineExcelUploads] u
        INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = u.[StoreId]
        ORDER BY u.[CreatedAt] DESC
      `),
    ]);

    return ok({
      stats,
      recentStores,
      recentUploads,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
