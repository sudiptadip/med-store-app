import "server-only";
import { queryMany, queryOne, sql, type SqlParam } from "@/lib/db/mssql";
import { escapeLikePattern } from "@/lib/validations/common";
import { expandMedicineSearchTerms } from "@/lib/search/medicine-search";

export type PublicAvailabilityStatus =
  | "IN_STOCK"
  | "LIMITED_STOCK"
  | "OUT_OF_STOCK"
  | "UNKNOWN";

export interface PublicCategoryItem {
  slug: string;
  name: string;
  count: number;
}

export interface PublicStoreProfile {
  storeName: string;
  ownerName: string | null;
  slug: string;
  logoUrl: string | null;
  licenseNumber: string | null;
  gstNumber: string | null;
  phone: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  openingHours: string | null;
  showPricesPublicly: boolean;
  showExactQtyPublicly: boolean;
  updatedAt: string;
  categories: PublicCategoryItem[];
  totalMedicines: number;
}

export interface PublicMedicineItem {
  medicineId: string;
  brandName: string;
  genericName: string;
  dosageForm: string | null;
  strength: string | null;
  packSize: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  companyName: string | null;
  requiresPrescription: boolean;
  availabilityStatus: PublicAvailabilityStatus;
  mrp: number | null;
  sellingPrice: number | null;
  quantity: number | null;
  updatedAt: string;
}

export interface PublicSearchParams {
  q?: string;
  category?: string;
  inStockOnly?: boolean;
  sortBy?: "brandName" | "sellingPrice";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

/**
 * Loads only approved public storefront metadata + active category counts.
 * Never returns StoreId, OwnerName, Email, LicenseNumber, GstNumber, or internal fields.
 */
export async function getPublicStoreBySlugV1(
  slug: string
): Promise<PublicStoreProfile | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const store = await queryOne<{
    StoreId: string;
    StoreName: string;
    OwnerName: string | null;
    Slug: string;
    LogoUrl: string | null;
    LicenseNumber: string | null;
    GstNumber: string | null;
    Phone: string | null;
    Email: string | null;
    AddressLine1: string | null;
    AddressLine2: string | null;
    City: string | null;
    State: string | null;
    PostalCode: string | null;
    Country: string | null;
    OpeningHours: string | null;
    ShowPricesPublicly: boolean;
    ShowExactQtyPublicly: boolean;
    UpdatedAt: Date;
  }>(
    `SELECT
       [StoreId], [StoreName], [OwnerName], [Slug], [LogoUrl], [LicenseNumber], [GstNumber],
       [Phone], [Email], [AddressLine1], [AddressLine2],
       [City], [State], [PostalCode], [Country], [OpeningHours],
       [ShowPricesPublicly], [ShowExactQtyPublicly], [UpdatedAt]
     FROM [dbo].[MedicalStores]
     WHERE [Slug] = @slug AND [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL`,
    [{ name: "slug", type: sql.NVarChar(80), value: cleanSlug }]
  );

  if (!store) return null;

  const [categoryRows, totalRow] = await Promise.all([
    queryMany<{
      CategorySlug: string;
      CategoryName: string;
      MedicineCount: number;
    }>(
      `SELECT
         cat.[Slug] AS [CategorySlug],
         cat.[CategoryName],
         COUNT(DISTINCT m.[MedicineId]) AS [MedicineCount]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       INNER JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
       WHERE sm.[StoreId] = @storeId
         AND sm.[IsActive] = 1
         AND m.[IsActive] = 1
         AND cat.[IsActive] = 1
         AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @storeId)
       GROUP BY cat.[Slug], cat.[CategoryName]
       ORDER BY cat.[CategoryName] ASC`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: store.StoreId }]
    ),
    queryOne<{ Total: number }>(
      `SELECT COUNT(DISTINCT sm.[MedicineId]) AS [Total]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1 AND m.[IsActive] = 1`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: store.StoreId }]
    ),
  ]);

  return {
    storeName: store.StoreName,
    ownerName: store.OwnerName,
    slug: store.Slug,
    logoUrl: store.LogoUrl,
    licenseNumber: store.LicenseNumber,
    gstNumber: store.GstNumber,
    phone: store.Phone,
    email: store.Email,
    addressLine1: store.AddressLine1,
    addressLine2: store.AddressLine2,
    city: store.City,
    state: store.State,
    postalCode: store.PostalCode,
    country: store.Country,
    openingHours: store.OpeningHours,
    showPricesPublicly: Boolean(store.ShowPricesPublicly),
    showExactQtyPublicly: Boolean(store.ShowExactQtyPublicly),
    updatedAt: store.UpdatedAt ? new Date(store.UpdatedAt).toISOString() : new Date().toISOString(),
    categories: categoryRows.map((c) => ({
      slug: c.CategorySlug,
      name: c.CategoryName,
      count: Number(c.MedicineCount ?? 0),
    })),
    totalMedicines: Number(totalRow?.Total ?? 0),
  };
}

/**
 * Searches public medicines for a single active storefront slug.
 * Strictly tenant-isolated and exposes only approved public fields.
 * Never exposes BatchNumber, ExpiryDate, RackLocation, InternalNotes, or exact qty
 * unless the store explicitly enables ShowExactQtyPublicly.
 */
export async function searchPublicStoreMedicinesV1(
  slug: string,
  input: PublicSearchParams
): Promise<{
  items: PublicMedicineItem[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
} | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const page = Math.max(1, Math.floor(input.page ?? 1));
  const pageSize = Math.min(Math.max(1, Math.floor(input.pageSize ?? 12)), 50);
  const sortDir = input.sortDir === "desc" ? "DESC" : "ASC";

  const store = await queryOne<{
    StoreId: string;
    ShowPricesPublicly: boolean;
    ShowExactQtyPublicly: boolean;
  }>(
    `SELECT [StoreId], [ShowPricesPublicly], [ShowExactQtyPublicly]
     FROM [dbo].[MedicalStores]
     WHERE [Slug] = @slug AND [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL`,
    [{ name: "slug", type: sql.NVarChar(80), value: cleanSlug }]
  );

  if (!store) return null;

  const where: string[] = [
    "sm.[StoreId] = @storeId",
    "sm.[IsActive] = 1",
    "m.[IsActive] = 1",
  ];
  const params: SqlParam[] = [
    { name: "storeId", type: sql.UniqueIdentifier, value: store.StoreId },
  ];

  const categorySlug = input.category?.trim().toLowerCase();
  if (categorySlug && categorySlug !== "all") {
    where.push("cat.[Slug] = @category AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @storeId)");
    params.push({ name: "category", type: sql.NVarChar(100), value: categorySlug });
  }

  const term = input.q?.trim();
  if (term) {
    const variants = expandMedicineSearchTerms(term);
    if (variants.length > 0) {
      const clauses = variants.map((v, idx) => {
        const paramName = `q${idx}`;
        params.push({
          name: paramName,
          type: sql.NVarChar(150),
          value: `%${escapeLikePattern(v)}%`,
        });
        return `(m.[BrandName] LIKE @${paramName} ESCAPE '\\' OR m.[GenericName] LIKE @${paramName} ESCAPE '\\' OR m.[Strength] LIKE @${paramName} ESCAPE '\\' OR comp.[CompanyName] LIKE @${paramName} ESCAPE '\\')`;
      });
      where.push(`(${clauses.join(" OR ")})`);
    }
  }

  const havingSql = input.inStockOnly
    ? "HAVING SUM(CASE WHEN sm.[IsAvailable] = 1 THEN sm.[Quantity] ELSE 0 END) > 0"
    : "";

  const whereSql = where.join(" AND ");
  const orderBy =
    input.sortBy === "sellingPrice" && store.ShowPricesPublicly
      ? `CASE WHEN MIN(sm.[SellingPrice]) IS NULL THEN 1 ELSE 0 END ASC, MIN(sm.[SellingPrice]) ${sortDir}, m.[BrandName] ASC`
      : `m.[BrandName] ${sortDir}`;
  const offset = (page - 1) * pageSize;

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total FROM (
       SELECT m.[MedicineId]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
       LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
       WHERE ${whereSql}
       GROUP BY m.[MedicineId]
       ${havingSql}
     ) agg`,
    params
  );

  const rows = await queryMany<{
    MedicineId: string;
    BrandName: string;
    GenericName: string;
    DosageForm: string | null;
    Strength: string | null;
    PackSize: string | null;
    RequiresPrescription: boolean;
    CategoryName: string | null;
    CategorySlug: string | null;
    CompanyName: string | null;
    AvailableQty: number | null;
    MinThreshold: number | null;
    MinMRP: number | null;
    MinSellingPrice: number | null;
    LastUpdatedAt: Date;
    BatchCount: number;
  }>(
    `SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm],
       m.[Strength], m.[PackSize], m.[RequiresPrescription],
       cat.[CategoryName], cat.[Slug] AS [CategorySlug], comp.[CompanyName],
       SUM(CASE WHEN sm.[IsAvailable] = 1 THEN sm.[Quantity] ELSE 0 END) AS [AvailableQty],
       MIN(sm.[LowStockThreshold]) AS [MinThreshold],
       MIN(sm.[MRP]) AS [MinMRP],
       MIN(sm.[SellingPrice]) AS [MinSellingPrice],
       MAX(sm.[UpdatedAt]) AS [LastUpdatedAt],
       COUNT(1) AS [BatchCount]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE ${whereSql}
     GROUP BY
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm],
       m.[Strength], m.[PackSize], m.[RequiresPrescription],
       cat.[CategoryName], cat.[Slug], comp.[CompanyName]
     ${havingSql}
     ORDER BY ${orderBy}
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
    [
      ...params,
      { name: "offset", type: sql.Int, value: offset },
      { name: "pageSize", type: sql.Int, value: pageSize },
    ]
  );

  const total = Number(countRow?.Total ?? 0);
  const showPrices = Boolean(store.ShowPricesPublicly);
  const showQty = Boolean(store.ShowExactQtyPublicly);

  const items: PublicMedicineItem[] = rows.map((row) => {
    let status: PublicAvailabilityStatus;
    if (row.AvailableQty === null || row.AvailableQty === undefined || row.BatchCount === 0) {
      status = "UNKNOWN";
    } else {
      const availQty = Number(row.AvailableQty);
      const threshold = Number(row.MinThreshold ?? 10);
      if (availQty <= 0) status = "OUT_OF_STOCK";
      else if (availQty <= threshold) status = "LIMITED_STOCK";
      else status = "IN_STOCK";
    }

    return {
      medicineId: row.MedicineId,
      brandName: row.BrandName,
      genericName: row.GenericName,
      dosageForm: row.DosageForm,
      strength: row.Strength,
      packSize: row.PackSize,
      categoryName: row.CategoryName,
      categorySlug: row.CategorySlug,
      companyName: row.CompanyName,
      requiresPrescription: Boolean(row.RequiresPrescription),
      availabilityStatus: status,
      mrp: showPrices && row.MinMRP !== null ? Number(row.MinMRP) : null,
      sellingPrice:
        showPrices && row.MinSellingPrice !== null ? Number(row.MinSellingPrice) : null,
      quantity:
        showQty && row.AvailableQty !== null ? Number(row.AvailableQty) : null,
      updatedAt: row.LastUpdatedAt
        ? new Date(row.LastUpdatedAt).toISOString()
        : new Date().toISOString(),
    };
  });

  return {
    items,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}
