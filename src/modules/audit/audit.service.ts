import "server-only";
import { prisma } from "@/lib/db";
import type { UserRole } from "@/types";

export interface WriteAuditLogInput {
  actorUserId?: string | null;
  actorRole: UserRole | "SYSTEM";
  storeId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        actorRole: input.actorRole,
        storeId: input.storeId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadataJson: input.metadata ? JSON.stringify(input.metadata) : null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    // Audit logging should never crash a successful business transaction.
    console.error("[AUDIT_LOG_WRITE_ERROR]", error);
  }
}

export async function listAuditLogs(params: {
  storeId?: string;
  action?: string;
  page: number;
  pageSize: number;
}) {
  const where: Record<string, unknown> = {};
  if (params.storeId) where.storeId = params.storeId;
  if (params.action) where.action = { contains: params.action };

  const skip = (params.page - 1) * params.pageSize;
  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: params.pageSize,
      include: {
        actor: {
          select: { name: true, email: true },
        },
        store: {
          select: { name: true, slug: true },
        },
      },
    }),
  ]);

  return {
    data: items.map((item) => ({
      id: item.id,
      actorRole: item.actorRole,
      actorName: item.actor?.name ?? "System",
      actorEmail: item.actor?.email ?? null,
      storeId: item.storeId,
      storeName: item.store?.name ?? null,
      storeSlug: item.store?.slug ?? null,
      action: item.action,
      entityType: item.entityType,
      entityId: item.entityId,
      metadataJson: item.metadataJson,
      ipAddress: item.ipAddress,
      createdAt: item.createdAt.toISOString(),
    })),
    meta: {
      page: params.page,
      pageSize: params.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
    },
  };
}
