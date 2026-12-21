import "server-only";
import { cacheTag, cacheLife } from "next/cache";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateTemporaryPassword, hashUserPassword } from "@/modules/auth/password";
import { writeAuditLog } from "@/modules/audit/audit.service";
import type { StoreTenantContext, SuperAdminContext } from "@/modules/auth/session";
import { USER_ROLES, type AdminStoreDTO, type PaginatedResponse, type StorePublicDTO } from "@/types";
import {
  emptyToNull,
  type CreateStoreParsed,
  type UpdateStoreParsed,
  type UpdateStoreSettingsParsed,
} from "./store.schemas";

export function storeCacheTag(slug: string): string {
  return `store:${slug.toLowerCase()}`;
}

export async function getPublicStoreBySlug(slug: string): Promise<StorePublicDTO | null> {
  "use cache";
  const normalized = slug.toLowerCase().trim();
  cacheTag(storeCacheTag(normalized));
  cacheLife("minutes");

  const store = await prisma.store.findFirst({
    where: {
      slug: normalized,
      isActive: true,
      isPublicVisible: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
      openingHours: true,
      showPricesPublicly: true,
      showExactQtyPublicly: true,
      updatedAt: true,
    },
  });

  if (!store) return null;

  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    phone: store.phone,
    address: store.address,
    city: store.city,
    state: store.state,
    postalCode: store.postalCode,
    openingHours: store.openingHours,
    showPricesPublicly: store.showPricesPublicly,
    showExactQtyPublicly: store.showExactQtyPublicly,
    updatedAt: store.updatedAt.toISOString(),
  };
}

export async function getSuperAdminDashboardStats(_ctx: SuperAdminContext) {
  const [totalStores, activeStores, totalMedicines, totalImports, recentStores] =
    await Promise.all([
      prisma.store.count(),
      prisma.store.count({ where: { isActive: true } }),
      prisma.storeMedicine.count({ where: { isActive: true } }),
      prisma.importBatch.count(),
      prisma.store.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          isActive: true,
          isPublicVisible: true,
          createdAt: true,
          _count: {
            select: { medicines: { where: { isActive: true } } },
          },
        },
      }),
    ]);

  return {
    totalStores,
    activeStores,
    inactiveStores: totalStores - activeStores,
    totalMedicines,
    totalImports,
    recentStores: recentStores.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      city: s.city,
      isActive: s.isActive,
      isPublicVisible: s.isPublicVisible,
      medicineCount: s._count.medicines,
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

export async function listStoresForAdmin(
  _ctx: SuperAdminContext,
  query: { q?: string; status: "all" | "active" | "inactive"; page: number; pageSize: number }
): Promise<PaginatedResponse<AdminStoreDTO>> {
  const where: Record<string, unknown> = {};
  if (query.status === "active") where.isActive = true;
  if (query.status === "inactive") where.isActive = false;

  if (query.q && query.q.length > 0) {
    where.OR = [
      { name: { contains: query.q } },
      { slug: { contains: query.q } },
      { city: { contains: query.q } },
      { email: { contains: query.q } },
      { licenseNumber: { contains: query.q } },
    ];
  }

  const skip = (query.page - 1) * query.pageSize;
  const [total, stores] = await Promise.all([
    prisma.store.count({ where }),
    prisma.store.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      include: {
        _count: {
          select: {
            medicines: { where: { isActive: true } },
            users: true,
            importBatches: true,
          },
        },
        users: {
          where: { role: USER_ROLES.STORE_ADMIN },
          orderBy: { createdAt: "asc" },
          take: 1,
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            mustChangePassword: true,
            lastLoginAt: true,
          },
        },
      },
    }),
  ]);

  return {
    data: stores.map((store) => ({
      id: store.id,
      name: store.name,
      slug: store.slug,
      licenseNumber: store.licenseNumber,
      phone: store.phone,
      email: store.email,
      address: store.address,
      city: store.city,
      state: store.state,
      postalCode: store.postalCode,
      openingHours: store.openingHours,
      isActive: store.isActive,
      isPublicVisible: store.isPublicVisible,
      showPricesPublicly: store.showPricesPublicly,
      showExactQtyPublicly: store.showExactQtyPublicly,
      createdAt: store.createdAt.toISOString(),
      updatedAt: store.updatedAt.toISOString(),
      _count: store._count,
      primaryAdmin: store.users[0]
        ? {
            ...store.users[0],
            lastLoginAt: store.users[0].lastLoginAt?.toISOString() ?? null,
          }
        : null,
    })),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getStoreDetailForAdmin(
  _ctx: SuperAdminContext,
  storeId: string
): Promise<AdminStoreDTO & { recentImports: Array<{ id: string; fileName: string; status: string; totalRows: number; createdAt: string }> }> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      _count: {
        select: {
          medicines: { where: { isActive: true } },
          users: true,
          importBatches: true,
        },
      },
      users: {
        where: { role: USER_ROLES.STORE_ADMIN },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          mustChangePassword: true,
          lastLoginAt: true,
        },
      },
      importBatches: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          fileName: true,
          status: true,
          totalRows: true,
          createdAt: true,
        },
      },
    },
  });

  if (!store) {
    throw AppError.notFound("Medical store not found.");
  }

  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    licenseNumber: store.licenseNumber,
    phone: store.phone,
    email: store.email,
    address: store.address,
    city: store.city,
    state: store.state,
    postalCode: store.postalCode,
    openingHours: store.openingHours,
    isActive: store.isActive,
    isPublicVisible: store.isPublicVisible,
    showPricesPublicly: store.showPricesPublicly,
    showExactQtyPublicly: store.showExactQtyPublicly,
    createdAt: store.createdAt.toISOString(),
    updatedAt: store.updatedAt.toISOString(),
    _count: store._count,
    primaryAdmin: store.users[0]
      ? {
          ...store.users[0],
          lastLoginAt: store.users[0].lastLoginAt?.toISOString() ?? null,
        }
      : null,
    recentImports: store.importBatches.map((b) => ({
      id: b.id,
      fileName: b.fileName,
      status: b.status,
      totalRows: b.totalRows,
      createdAt: b.createdAt.toISOString(),
    })),
  };
}

export async function createStoreWithAdmin(
  ctx: SuperAdminContext,
  input: CreateStoreParsed
) {
  const existingSlug = await prisma.store.findUnique({
    where: { slug: input.slug },
    select: { id: true },
  });
  if (existingSlug) {
    throw AppError.conflict("That public store URL slug is already in use.", {
      slug: ["Choose a different URL slug."],
    });
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: input.adminEmail },
    select: { id: true },
  });
  if (existingUser) {
    throw AppError.conflict("A user account with this admin email already exists.", {
      adminEmail: ["Use a unique email address for this store admin."],
    });
  }

  const tempPassword = generateTemporaryPassword(12);
  const passwordHash = await hashUserPassword(tempPassword);
  const storeId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();

  const created = await prisma.$transaction(async (tx) => {
    const store = await tx.store.create({
      data: {
        id: storeId,
        name: input.name,
        slug: input.slug,
        licenseNumber: emptyToNull(input.licenseNumber),
        phone: emptyToNull(input.phone),
        email: emptyToNull(input.email),
        address: emptyToNull(input.address),
        city: emptyToNull(input.city),
        state: emptyToNull(input.state),
        postalCode: emptyToNull(input.postalCode),
        openingHours: emptyToNull(input.openingHours),
        isActive: true,
        isPublicVisible: true,
        showPricesPublicly: input.showPricesPublicly,
        showExactQtyPublicly: input.showExactQtyPublicly,
      },
    });

    const user = await tx.user.create({
      data: {
        id: userId,
        name: input.adminName,
        email: input.adminEmail,
        emailVerified: true,
        role: USER_ROLES.STORE_ADMIN,
        storeId: store.id,
        isActive: true,
        mustChangePassword: true,
      },
    });

    await tx.account.create({
      data: {
        id: accountId,
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: passwordHash,
      },
    });

    return { store, user };
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: created.store.id,
    action: "STORE_CREATED",
    entityType: "Store",
    entityId: created.store.id,
    metadata: {
      name: created.store.name,
      slug: created.store.slug,
      adminEmail: created.user.email,
    },
  });

  return {
    storeId: created.store.id,
    name: created.store.name,
    slug: created.store.slug,
    adminEmail: created.user.email,
    temporaryPassword: tempPassword,
  };
}

export async function updateStoreForAdmin(
  ctx: SuperAdminContext,
  storeId: string,
  input: UpdateStoreParsed
) {
  const existing = await prisma.store.findUnique({ where: { id: storeId } });
  if (!existing) throw AppError.notFound("Medical store not found.");

  if (existing.slug !== input.slug) {
    const conflict = await prisma.store.findUnique({ where: { slug: input.slug } });
    if (conflict && conflict.id !== storeId) {
      throw AppError.conflict("That public URL slug is already taken.", {
        slug: ["Choose a different slug."],
      });
    }
  }

  const updated = await prisma.store.update({
    where: { id: storeId },
    data: {
      name: input.name,
      slug: input.slug,
      licenseNumber: emptyToNull(input.licenseNumber),
      phone: emptyToNull(input.phone),
      email: emptyToNull(input.email),
      address: emptyToNull(input.address),
      city: emptyToNull(input.city),
      state: emptyToNull(input.state),
      postalCode: emptyToNull(input.postalCode),
      openingHours: emptyToNull(input.openingHours),
      isActive: input.isActive,
      isPublicVisible: input.isPublicVisible,
      showPricesPublicly: input.showPricesPublicly,
      showExactQtyPublicly: input.showExactQtyPublicly,
    },
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: updated.id,
    action: "STORE_UPDATED",
    entityType: "Store",
    entityId: updated.id,
    metadata: {
      oldSlug: existing.slug,
      newSlug: updated.slug,
      isActive: updated.isActive,
      isPublicVisible: updated.isPublicVisible,
    },
  });

  return {
    id: updated.id,
    oldSlug: existing.slug,
    newSlug: updated.slug,
  };
}

export async function toggleStoreActiveStatus(
  ctx: SuperAdminContext,
  storeId: string,
  isActive: boolean
) {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw AppError.notFound("Medical store not found.");

  await prisma.$transaction(async (tx) => {
    await tx.store.update({
      where: { id: storeId },
      data: { isActive },
    });

    // Revoke active sessions immediately when suspending a store
    if (!isActive) {
      const storeUserIds = await tx.user.findMany({
        where: { storeId },
        select: { id: true },
      });
      if (storeUserIds.length > 0) {
        await tx.session.deleteMany({
          where: { userId: { in: storeUserIds.map((u) => u.id) } },
        });
      }
    }
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId,
    action: isActive ? "STORE_ACTIVATED" : "STORE_SUSPENDED",
    entityType: "Store",
    entityId: storeId,
    metadata: { slug: store.slug },
  });

  return { slug: store.slug, isActive };
}

export async function resetStoreAdminPassword(ctx: SuperAdminContext, storeId: string) {
  const adminUser = await prisma.user.findFirst({
    where: { storeId, role: USER_ROLES.STORE_ADMIN },
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, store: { select: { name: true, slug: true } } },
  });

  if (!adminUser) {
    throw AppError.notFound("No Store Admin account found for this store.");
  }

  const tempPassword = generateTemporaryPassword(12);
  const passwordHash = await hashUserPassword(tempPassword);

  await prisma.$transaction(async (tx) => {
    const existingAccount = await tx.account.findFirst({
      where: { userId: adminUser.id, providerId: "credential" },
    });
    if (existingAccount) {
      await tx.account.update({
        where: { id: existingAccount.id },
        data: { password: passwordHash },
      });
    } else {
      await tx.account.create({
        data: {
          id: crypto.randomUUID(),
          accountId: adminUser.id,
          providerId: "credential",
          userId: adminUser.id,
          password: passwordHash,
        },
      });
    }

    await tx.user.update({
      where: { id: adminUser.id },
      data: { mustChangePassword: true },
    });

    // Invalidate all existing sessions for security
    await tx.session.deleteMany({ where: { userId: adminUser.id } });
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId,
    action: "STORE_ADMIN_PASSWORD_RESET",
    entityType: "User",
    entityId: adminUser.id,
    metadata: { email: adminUser.email },
  });

  return {
    adminEmail: adminUser.email,
    temporaryPassword: tempPassword,
  };
}

export async function getStoreSettingsForTenant(ctx: StoreTenantContext) {
  const store = await prisma.store.findUnique({
    where: { id: ctx.storeId },
    select: {
      id: true,
      name: true,
      slug: true,
      licenseNumber: true,
      phone: true,
      email: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
      openingHours: true,
      isPublicVisible: true,
      showPricesPublicly: true,
      showExactQtyPublicly: true,
    },
  });
  if (!store) throw AppError.notFound("Store not found.");
  return store;
}

export async function updateStoreSettingsForTenant(
  ctx: StoreTenantContext,
  input: UpdateStoreSettingsParsed
) {
  const updated = await prisma.store.update({
    where: { id: ctx.storeId },
    data: {
      name: input.name,
      phone: emptyToNull(input.phone),
      email: emptyToNull(input.email),
      address: emptyToNull(input.address),
      city: emptyToNull(input.city),
      state: emptyToNull(input.state),
      postalCode: emptyToNull(input.postalCode),
      openingHours: emptyToNull(input.openingHours),
      isPublicVisible: input.isPublicVisible,
      showPricesPublicly: input.showPricesPublicly,
      showExactQtyPublicly: input.showExactQtyPublicly,
    },
    select: { id: true, slug: true },
  });

  await writeAuditLog({
    actorUserId: ctx.userId,
    actorRole: ctx.role,
    storeId: ctx.storeId,
    action: "STORE_SETTINGS_UPDATED",
    entityType: "Store",
    entityId: ctx.storeId,
  });

  return updated;
}
