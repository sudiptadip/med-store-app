import "server-only";
import sql from "mssql";

const globalForMssql = globalThis as unknown as {
  medstorePlatformPool: Promise<sql.ConnectionPool> | undefined;
};

export type SqlParamValue = string | number | boolean | Date | null | undefined;
export type SqlParamType =
  | sql.ISqlTypeFactoryWithNoParams
  | sql.ISqlTypeFactoryWithLength
  | sql.ISqlTypeFactoryWithPrecisionScale
  | sql.ISqlType;

export interface SqlParam {
  name: string;
  type: SqlParamType;
  value: SqlParamValue;
}

function parseSqlServerUrl(url: string): sql.config {
  const withoutProtocol = url.trim().replace(/^sqlserver:\/\//i, "");
  const [hostPart, ...paramParts] = withoutProtocol.split(";").filter(Boolean);
  if (!hostPart) {
    throw new Error("Invalid SQL Server connection string: missing host.");
  }

  const [serverRaw, portRaw] = hostPart.split(":");
  const config: sql.config = {
    server: serverRaw.trim(),
    port: portRaw ? Number(portRaw) : 1433,
    options: {
      encrypt: true,
      trustServerCertificate: true,
    },
    pool: {
      max: 15,
      min: 0,
      idleTimeoutMillis: 30_000,
    },
    requestTimeout: 30_000,
    connectionTimeout: 15_000,
  };

  for (const part of paramParts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const rawValue = part.slice(idx + 1).trim();
    const value =
      rawValue.startsWith("{") && rawValue.endsWith("}")
        ? rawValue.slice(1, -1)
        : rawValue;

    if (key === "database" || key === "initial catalog") config.database = value;
    else if (key === "user" || key === "username" || key === "uid") config.user = value;
    else if (key === "password" || key === "pwd") config.password = value;
    else if (key === "encrypt") config.options!.encrypt = value.toLowerCase() === "true";
    else if (key === "trustservercertificate") {
      config.options!.trustServerCertificate = value.toLowerCase() === "true";
    }
  }

  return config;
}

function getConnectionConfig(): sql.config {
  const connStr = process.env.PLATFORM_DATABASE_URL;
  if (!connStr) {
    throw new Error(
      "PLATFORM_DATABASE_URL is not configured. Point it to MedStorePlatformDb in .env.local."
    );
  }
  return parseSqlServerUrl(connStr);
}

export async function getDbPool(): Promise<sql.ConnectionPool> {
  if (!globalForMssql.medstorePlatformPool) {
    const poolPromise = new sql.ConnectionPool(getConnectionConfig())
      .connect()
      .catch((err) => {
        globalForMssql.medstorePlatformPool = undefined;
        throw err;
      });
    globalForMssql.medstorePlatformPool = poolPromise;
  }
  return globalForMssql.medstorePlatformPool;
}

export type QueryExecutor = sql.ConnectionPool | sql.Transaction;

function applyParams(request: sql.Request, params: SqlParam[]): sql.Request {
  for (const param of params) {
    const value = param.value === undefined ? null : param.value;
    request.input(param.name, param.type as sql.ISqlType, value);
  }
  return request;
}

export async function executeQuery<T = Record<string, unknown>>(
  statement: string,
  params: SqlParam[] = [],
  executor?: QueryExecutor
): Promise<sql.IResult<T>> {
  const target = executor ?? (await getDbPool());
  const request = target instanceof sql.Transaction ? new sql.Request(target) : target.request();
  applyParams(request, params);
  return request.query<T>(statement);
}

export async function queryMany<T = Record<string, unknown>>(
  statement: string,
  params: SqlParam[] = [],
  executor?: QueryExecutor
): Promise<T[]> {
  const result = await executeQuery<T>(statement, params, executor);
  return result.recordset ?? [];
}

export async function queryOne<T = Record<string, unknown>>(
  statement: string,
  params: SqlParam[] = [],
  executor?: QueryExecutor
): Promise<T | null> {
  const rows = await queryMany<T>(statement, params, executor);
  return rows[0] ?? null;
}

export async function withTransaction<T>(
  work: (tx: sql.Transaction) => Promise<T>
): Promise<T> {
  const pool = await getDbPool();
  const tx = new sql.Transaction(pool);
  await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
  try {
    const result = await work(tx);
    await tx.commit();
    return result;
  } catch (error) {
    try {
      await tx.rollback();
    } catch {
      // Ignore rollback errors if transaction already aborted by SQL Server
    }
    throw error;
  }
}

export { sql };
