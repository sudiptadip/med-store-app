import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { USER_ROLES, type UserRole } from "@/types";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  storeId: string | null;
  storeName: string | null;
  storeSlug: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface StoreTenantContext {
  userId: string;
  userName: string;
  userEmail: string;
  role: "STORE_ADMIN";
  storeId: string;
  storeName: string;
  storeSlug: string;
}

export interface SuperAdminContext {
  userId: string;
  userName: string;
  userEmail: string;
  role: "SUPER_ADMIN";
}

/**
 * Reads and verifies the current session against SQL Server.
 * Never trusts cookies or client claims without confirming active user & store status.
 */
export async function getVerifiedUser(): Promise<AuthenticatedUser | null> {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });
  if (!session?.user?.id) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      storeId: true,
      isActive: true,
      mustChangePassword: true,
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
        },
      },
    },
  });

  if (!dbUser || !dbUser.isActive) {
    return null;
  }

  const role: UserRole =
    dbUser.role === USER_ROLES.SUPER_ADMIN ? USER_ROLES.SUPER_ADMIN : USER_ROLES.STORE_ADMIN;

  // Store Admins cannot access anything if their store has been suspended.
  if (role === USER_ROLES.STORE_ADMIN && (!dbUser.store || !dbUser.store.isActive)) {
    return null;
  }

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role,
    storeId: dbUser.storeId,
    storeName: dbUser.store?.name ?? null,
    storeSlug: dbUser.store?.slug ?? null,
    isActive: dbUser.isActive,
    mustChangePassword: dbUser.mustChangePassword,
  };
}

/**
 * For Server Component pages/layouts (redirects on failure).
 */
export async function requireSuperAdminPage(): Promise<SuperAdminContext> {
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=/admin");
  if (user.mustChangePassword) redirect("/change-password");
  if (user.role !== USER_ROLES.SUPER_ADMIN || user.storeId !== null) {
    redirect("/unauthorized");
  }
  return {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: "SUPER_ADMIN",
  };
}

export async function requireStoreAdminPage(): Promise<StoreTenantContext> {
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=/store");
  if (user.mustChangePassword) redirect("/change-password");
  if (
    user.role !== USER_ROLES.STORE_ADMIN ||
    !user.storeId ||
    !user.storeSlug ||
    !user.storeName
  ) {
    redirect("/unauthorized");
  }
  return {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: "STORE_ADMIN",
    storeId: user.storeId,
    storeName: user.storeName,
    storeSlug: user.storeSlug,
  };
}

export async function requireAuthenticatedPage(): Promise<AuthenticatedUser> {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * For Route Handlers and Server Actions (throws typed AppError).
 */
export async function requireSuperAdminApi(): Promise<SuperAdminContext> {
  const user = await getVerifiedUser();
  if (!user) throw AppError.unauthenticated();
  if (user.mustChangePassword) throw AppError.passwordChangeRequired();
  if (user.role !== USER_ROLES.SUPER_ADMIN || user.storeId !== null) {
    throw AppError.forbidden("Super Admin access required.");
  }
  return {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: "SUPER_ADMIN",
  };
}

export async function requireStoreAdminApi(): Promise<StoreTenantContext> {
  const user = await getVerifiedUser();
  if (!user) throw AppError.unauthenticated();
  if (user.mustChangePassword) throw AppError.passwordChangeRequired();
  if (
    user.role !== USER_ROLES.STORE_ADMIN ||
    !user.storeId ||
    !user.storeSlug ||
    !user.storeName
  ) {
    throw AppError.forbidden("Medical Store Admin access required.");
  }
  return {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: "STORE_ADMIN",
    storeId: user.storeId,
    storeName: user.storeName,
    storeSlug: user.storeSlug,
  };
}
