import "server-only";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { getAvailabilityStatus } from "@/lib/utils";
import { writeAuditLog } from "@/modules/audit/audit.service";
import type { StoreTenantContext } from "@/modules/auth/session";
import type { PaginatedResponse, PublicMedicineDTO, StoreMedicineDTO } from "@/types";
import {
  buildNormalizedMedicineKey,
  parseNullableDate,
  parseNullableMoney,
  parseNullableText,
  type MedicineParsed,
} from "./medicine.schemas";

function toStoreMedicineDTO(med: {
  id: string;
  medicineCode: string | null;
  brandName: string;
  genericName: string;
  manufacturer: string | null;
  dosageForm: string | null;
  strength: string | null;
  packSize: string | null;
  category: string | null;
  mrp: { toNumber: () => number } | number | null;
  sellingPrice: { toNumber: () => number } | number | null;
  stockQty: number;
  lowStockThreshold: number;
  isAvailable: boolean;
  isActive: boolean;
  requiresPrescription: boolean;
  batchNumber: string | null;
  expiryDate: Date | null;
  rackLocation: string | null;
  updatedAt: Date;
}): StoreMedicineDTO {
  const mrp = med.mrp === null ? null : typeof med.mrp === "number" ? med.mrp : med.mrp.toNumber();
  const sellingPrice =
    med.sellingPrice === null
      ? null
      : typeof med.sellingPrice === "number"
        ? med.sellingPrice
        : med.sellingPrice.toNumber();

  return {
    id: med.id,
    medicineCode: med.medicineCode,
    brandName: med.brandName,
    genericName: med.genericName,
    manufacturer: med.manufacturer,
    dosageForm: med.dosageForm,
    strength: med.strength,
    packSize: med.packSize,
    category: med.category,
    mrp,
    sellingPrice,
    stockQty: med.stockQty,
    lowStockThreshold: med.lowStockThreshold,
    isAvailable: med.isAvailable,
    isActive: med.isActive,
    requiresPrescription: med.requiresPrescription,
    batchNumber: med.batchNumber,
    expiryDate: med.expiryDate ? med.expiryDate.toISOString() : null,
    rackLocation: med.rackLocation,
    availabilityStatus: getAvailabilityStatus(med.isAvailable, med.stockQty, med.lowStockThreshold),
    updatedAt: med.updatedAt.toISOString(),
  };
}

export async function getStoreDashboardStats(ctx: StoreTenantContext) {
  const [totalMedicines, availableCount, outOfStockCount, lowStockCandidates, recentImports] =
    await Promise.all([
      prisma.storeMedicine.count({ where: { storeId: ctx.storeId, isActive: true } }),
      prisma.storeMedicine.count({
        where: { storeId: ctx.storeId, isActive: true, isAvailable: true, stockQty: { gt: 0 } },
      }),
      prisma.storeMedicine.count({
        where: {
          storeId: ctx.storeId,
          isActive: true,
          OR: [{ isAvailable: false }, { stockQty: 0 }],
        },
      }),
      prisma.storeMedicine.findMany({
        where: { storeId: ctx.storeId, isActive: true, isAvailable: true, stockQty: { gt: 0 } },
        select: {
          id: true,
          brandName: true,
          genericName: true,
          strength: true,
          stockQty: true,
          lowStockThreshold: true,
        },
        orderBy: { stockQty: "asc" },
        take: 100,
      }),
      prisma.importBatch.findMany({
        where: { storeId: ctx.storeId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          fileName: true,
          status: true,
          totalRows: true,
          insertedCount: true,
          updatedCount: true,
          errorCount: true,
          createdAt: true,
        },
      }),
    ]);

  const lowStockItems = lowStockCandidates.filter((m) => m.stockQty <= m.lowStockThreshold);

  return {
    totalMedicines,
    availableCount,
    outOfStockCount,
    lowStockCount: lowStockItems.length,
    lowStockItems: lowStockItems.slice(0, 6),
    recentImports: recentImports.map((b) => ({
      ...b,
      createdAt: b.createdAt.toISOString(),
    })),
  };
}

export async function listStoreMedicines(
  ctx: StoreTenantContext,
  query: {
    q?: string;
    category?: string;
    availability: "all" | "in_stock" | "low_stock" | "out_of_stock";
    sort: "name_asc" | "name_desc" | "stock_asc" | "stock_desc" | "updated_desc";
    page: number;
    pageSize: number;
  }
): Promise<PaginatedResponse<StoreMedicineDTO>> {
  const andConditions: Record<string, unknown>[] = [
    { storeId: ctx.storeId },
    { isActive: true },
  ];

  if (query.category && query.category.length > 0 && query.category !== "all") {
    andConditions.push({ category: query.category });
  }

  if (query.availability === "in_stock") {
    andConditions.push({ isAvailable: true, stockQty: { gt: 0 } });
  } else if (query.availability === "out_of_stock") {
    andConditions.push({ OR: [{ isAvailable: false }, { stockQty: 0 }] });
  } else if (query.availability === "low_stock") {
    andConditions.push({ isAvailable: true, stockQty: { gt: 0 } });
  }

  if (query.q && query.q.length > 0) {
    const tokens = query.q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const token of tokens) {
      andConditions.push({
        OR: [
          { brandName: { contains: token } },
          { genericName: { contains: token } },
          { manufacturer: { contains: token } },
          { medicineCode: { contains: token } },
          { strength: { contains: token } },
        ],
      });
    }
  }

  const orderBy =
    query.sort === "name_asc"
      ? { brandName: "asc" as const }
      : query.sort === "name_desc"
        ? { brandName: "desc" as const }
        : query.sort === "stock_asc"
          ? { stockQty: "asc" as const }
          : query.sort === "stock_desc"
            ? { stockQty: "desc" as const }
            : { updatedAt: "desc" as const };

  const where = { AND: andConditions };

  // Low stock compares two columns (stockQty <= lowStockThreshold); handle cleanly
  if (query.availability === "low_stock") {
    const allCandidates = await prisma.storeMedicine.findMany({
      where,
      orderBy,
    });
    const filtered = allCandidates.filter((m) => m.stockQty <= m.lowStockThreshold);
    const total = filtered.length;
    const start = (query.page - 1) * query.pageSize;
    return {
      data: filtered.slice(start, start + query.pageSize).map(toStoreMedicineDTO),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      },
    };
  }

  const skip = (query.page - 1) * query.pageSize;
  const [total, rows] = await Promise.all([
    prisma.storeMedicine.count({ where }),
    prisma.storeMedicine.findMany({
      where,
      orderBy,
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    data: rows.map(toStoreMedicineDTO),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getStoreMedicineById(
  ctx: StoreTenantContext,
  medicineId: string
): Promise<StoreMedicineDTO> {
  const med = await prisma.storeMedicine.findFirst({
    where: {
      id: medicineId,
      storeId: ctx.storeId,
      isActive: true,
    },
  });
  if (!med) {
    throw AppError.notFound("Medicine not found in your store inventory.");
  }
  return toStoreMedicineDTO(med);
}

export async function createStoreMedicine(ctx: StoreTenantContext, input: MedicineParsed) {
  const medicineCode = parseNullableText(input.medicineCode);
  const manufacturer = parseNullableText(input.manufacturer);
  const dosageForm = parseNullableText(input.dosageForm);
  const strength = parseNullableText(input.strength);
  const packSize = parseNullableText(input.packSize);
  const category = parseNullableText(input.category);
  const batchNumber = parseNullableText(input.batchNumber);
  const rackLocation = parseNullableText(input.rackLocation);
  const mrp = parseNullableMoney(input.mrp);
  const sellingPrice = parseNullableMoney(input.sellingPrice);
  const expiryDate = parseNullableDate(input.expiryDate);
  const stockQty = Number(input.stockQty);
  const lowStockThreshold = Number(input.lowStockThreshold);

  const normalizedKey = buildNormalizedMedicineKey({
    medicineCode,
    brandName: input.brandName,
    strength,
    dosageForm,
    packSize,
  });

  if (medicineCode) {
    const existingCode = await prisma.storeMedicine.findFirst({
      where: { storeId: ctx.storeId, medicineCode, isActive: true },
      select: { id: true },
    });
    if (existingCode) {
      throw AppError.conflict("A medicine with this SKU/code already exists in your store.", {
        medicineCode: ["Use a unique SKU/code."],
      });
    }
  }

  const created = await prisma.storeMedicine.upsert({
    where: {
      storeId_normalizedKey: {
        storeId: ctx.storeId,
        normalizedKey,
      },
    },
    create: {
      storeId: ctx.storeId,
      normalizedKey,
      medicineCode,
      brandName: input.brandName,
      genericName: input.genericName,
      manufacturer,
      dosageForm,
      strength,
      packSize,
      category,
      mrp,
      sellingPrice,
      stockQty,
      lowStockThreshold,
      isAvailable: stockQty === 0 ? false : input.isAvailable,
      isActive: true,
      requiresPrescription: input.requiresPrescription,
      batchNumber,
      expiryDate,
      rackLocation,
    },
    update: {
      medicineCode,
      brandName: input.brandName,
      genericName: input.genericName,
      manufacturer,
      dosageForm,
      strength,
      packSize,
      category,
      mrp,
      sellingPrice,
      stockQty,
      lowStockThreshold,
      isAvailable: stockQty === 0 ? false : input.isAvailable,
      isActive: true,
      requiresPrescription: input.requiresPrescription,
      batchNumber,
      expiryDate,
      rackLocation,
    },
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: ctx.storeId,
    action: "MEDICINE_CREATED",
    entityType: "StoreMedicine",
    entityId: created.id,
    metadata: { brandName: created.brandName, stockQty: created.stockQty },
  });

  return toStoreMedicineDTO(created);
}

export async function updateStoreMedicine(
  ctx: StoreTenantContext,
  medicineId: string,
  input: MedicineParsed
) {
  const existing = await prisma.storeMedicine.findFirst({
    where: { id: medicineId, storeId: ctx.storeId, isActive: true },
  });
  if (!existing) {
    throw AppError.notFound("Medicine not found in your store inventory.");
  }

  const medicineCode = parseNullableText(input.medicineCode);
  const manufacturer = parseNullableText(input.manufacturer);
  const dosageForm = parseNullableText(input.dosageForm);
  const strength = parseNullableText(input.strength);
  const packSize = parseNullableText(input.packSize);
  const category = parseNullableText(input.category);
  const batchNumber = parseNullableText(input.batchNumber);
  const rackLocation = parseNullableText(input.rackLocation);
  const mrp = parseNullableMoney(input.mrp);
  const sellingPrice = parseNullableMoney(input.sellingPrice);
  const expiryDate = parseNullableDate(input.expiryDate);
  const stockQty = Number(input.stockQty);
  const lowStockThreshold = Number(input.lowStockThreshold);

  if (medicineCode && medicineCode !== existing.medicineCode) {
    const dup = await prisma.storeMedicine.findFirst({
      where: {
        storeId: ctx.storeId,
        medicineCode,
        isActive: true,
        id: { not: medicineId },
      },
      select: { id: true },
    });
    if (dup) {
      throw AppError.conflict("Another medicine already uses this SKU/code.", {
        medicineCode: ["Use a unique SKU/code."],
      });
    }
  }

  const normalizedKey = buildNormalizedMedicineKey({
    medicineCode,
    brandName: input.brandName,
    strength,
    dosageForm,
    packSize,
  });

  const updated = await prisma.storeMedicine.update({
    where: { id: medicineId },
    data: {
      normalizedKey,
      medicineCode,
      brandName: input.brandName,
      genericName: input.genericName,
      manufacturer,
      dosageForm,
      strength,
      packSize,
      category,
      mrp,
      sellingPrice,
      stockQty,
      lowStockThreshold,
      isAvailable: stockQty === 0 ? false : input.isAvailable,
      requiresPrescription: input.requiresPrescription,
      batchNumber,
      expiryDate,
      rackLocation,
    },
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: ctx.storeId,
    action: "MEDICINE_UPDATED",
    entityType: "StoreMedicine",
    entityId: updated.id,
    metadata: { brandName: updated.brandName, stockQty: updated.stockQty },
  });

  return toStoreMedicineDTO(updated);
}

export async function toggleMedicineAvailability(
  ctx: StoreTenantContext,
  medicineId: string,
  isAvailable: boolean
) {
  const result = await prisma.storeMedicine.updateMany({
    where: { id: medicineId, storeId: ctx.storeId, isActive: true },
    data: { isAvailable },
  });

  if (result.count === 0) {
    throw AppError.notFound("Medicine not found in your store inventory.");
  }

  return { id: medicineId, isAvailable };
}

export async function deleteStoreMedicine(ctx: StoreTenantContext, medicineId: string) {
  const result = await prisma.storeMedicine.updateMany({
    where: { id: medicineId, storeId: ctx.storeId, isActive: true },
    data: { isActive: false, isAvailable: false },
  });

  if (result.count === 0) {
    throw AppError.notFound("Medicine not found in your store inventory.");
  }

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: ctx.storeId,
    action: "MEDICINE_DELETED",
    entityType: "StoreMedicine",
    entityId: medicineId,
  });

  return { id: medicineId };
}

export async function listAllStoreMedicinesForExport(ctx: StoreTenantContext) {
  const rows = await prisma.storeMedicine.findMany({
    where: { storeId: ctx.storeId, isActive: true },
    orderBy: { brandName: "asc" },
  });
  return rows.map(toStoreMedicineDTO);
}

/**
 * Public-facing medicine search strictly scoped to an active & visible store slug.
 * Never returns rackLocation, batchNumber, expiryDate, or store admin data.
 */
export async function searchPublicStoreMedicines(
  slug: string,
  query: { q?: string; category?: string; inStockOnly: boolean; page: number; pageSize: number }
): Promise<PaginatedResponse<PublicMedicineDTO> & { categories: string[] }> {
  const store = await prisma.store.findFirst({
    where: {
      slug: slug.toLowerCase().trim(),
      isActive: true,
      isPublicVisible: true,
    },
    select: {
      id: true,
      showPricesPublicly: true,
      showExactQtyPublicly: true,
    },
  });

  if (!store) {
    throw AppError.notFound("This medical store is not available.");
  }

  const andConditions: Record<string, unknown>[] = [
    { storeId: store.id },
    { isActive: true },
  ];

  if (query.category && query.category.length > 0 && query.category !== "all") {
    andConditions.push({ category: query.category });
  }

  if (query.inStockOnly) {
    andConditions.push({ isAvailable: true, stockQty: { gt: 0 } });
  }

  if (query.q && query.q.length > 0) {
    const tokens = query.q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const token of tokens) {
      andConditions.push({
        OR: [
          { brandName: { contains: token } },
          { genericName: { contains: token } },
          { manufacturer: { contains: token } },
          { strength: { contains: token } },
          { dosageForm: { contains: token } },
        ],
      });
    }
  }

  const where = { AND: andConditions };
  const skip = (query.page - 1) * query.pageSize;

  const [total, rows, categoryRows] = await Promise.all([
    prisma.storeMedicine.count({ where }),
    prisma.storeMedicine.findMany({
      where,
      orderBy: [{ isAvailable: "desc" }, { brandName: "asc" }],
      skip,
      take: query.pageSize,
      select: {
        id: true,
        brandName: true,
        genericName: true,
        manufacturer: true,
        dosageForm: true,
        strength: true,
        packSize: true,
        category: true,
        requiresPrescription: true,
        isAvailable: true,
        stockQty: true,
        lowStockThreshold: true,
        mrp: true,
        sellingPrice: true,
        updatedAt: true,
      },
    }),
    prisma.storeMedicine.findMany({
      where: { storeId: store.id, isActive: true, category: { not: null } },
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
  ]);

  return {
    data: rows.map((row) => ({
      id: row.id,
      brandName: row.brandName,
      genericName: row.genericName,
      manufacturer: row.manufacturer,
      dosageForm: row.dosageForm,
      strength: row.strength,
      packSize: row.packSize,
      category: row.category,
      requiresPrescription: row.requiresPrescription,
      availabilityStatus: getAvailabilityStatus(
        row.isAvailable,
        row.stockQty,
        row.lowStockThreshold
      ),
      mrp: store.showPricesPublicly && row.mrp !== null ? row.mrp.toNumber() : null,
      sellingPrice:
        store.showPricesPublicly && row.sellingPrice !== null
          ? row.sellingPrice.toNumber()
          : null,
      stockQty: store.showExactQtyPublicly ? row.stockQty : null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
    categories: categoryRows
      .map((c) => c.category)
      .filter((c): c is string => Boolean(c && c.trim())),
  };
}
