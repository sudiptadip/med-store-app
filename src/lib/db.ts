import "server-only";
import { PrismaMssql } from "@prisma/adapter-mssql";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    // Allow Next.js build-time module evaluation without crashing when env is unset;
    // actual DB queries will still throw cleanly if DATABASE_URL is missing at runtime.
    const placeholderAdapter = new PrismaMssql(
      "sqlserver://localhost:1433;database=MedStoreDb;encrypt=true;trustServerCertificate=true"
    );
    return new PrismaClient({ adapter: placeholderAdapter });
  }

  const adapter = new PrismaMssql(connectionString, {
    onPoolError: (err) => {
      console.error("[SQL_SERVER_POOL_ERROR]", err);
    },
    onConnectionError: (err) => {
      console.error("[SQL_SERVER_CONNECTION_ERROR]", err);
    },
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
