# MedVerify Platform — Installation & Deployment Guide

## 1. Prerequisites

- **Node.js** `20+` (tested on Node `24.20.0`)
- **Microsoft SQL Server** `2022` / `2025` (or Express edition `localhost\SQLEXPRESS`)
- **`sqlcmd`** CLI for running database setup & backup scripts
- **Windows Server / Linux** host behind HTTPS (IIS, Nginx, Caddy, or Azure/Cloud load balancer)

---

## 2. Database Setup (Microsoft SQL Server)

1. Enable **Mixed Mode Authentication** and **TCP/IP port 1433** (clear dynamic ports in SQL Server Configuration Manager) and restart the SQL Server service.
2. Create a dedicated least-privilege SQL login (example: `medstore_app`) with a strong password and `db_owner` on `MedStorePlatformDb`.
3. Run the database scripts **in exact order** using `sqlcmd -I` (`QUOTED_IDENTIFIER ON` is required for filtered unique indexes and computed columns):

```powershell
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\01_create_tables.sql"
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\02_indexes.sql"
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\03_seed_sample_data.sql"   # Dev/demo only
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\04_auth_sessions_and_permissions.sql"
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\05_store_gst_owner.sql"
sqlcmd -S "localhost\SQLEXPRESS" -E -b -I -i "database\06_search_inventory_indexes.sql"
```

> **Production Security Note:** Do **not** run `03_seed_sample_data.sql` with demo passwords in production. Instead, create a single Super Admin with a strong unique password and rotate it immediately on first login.

---

## 3. Environment Configuration

Copy `.env.example` to `.env.local` (or configure secrets in your hosting environment / Key Vault):

```powershell
Copy-Item .env.example .env.local
```

Generate a cryptographically random `BETTER_AUTH_SECRET` (minimum 32 bytes):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Required production variables:

| Variable | Description |
| --- | --- |
| `PLATFORM_DATABASE_URL` | `sqlserver://HOST:1433;database=MedStorePlatformDb;user=medstore_app;password=...;encrypt=true;trustServerCertificate=false` (use `true` only for local self-signed dev certs) |
| `DATABASE_URL` | Legacy Prisma connection string (keep configured if legacy `/api/auth/*` routes remain mounted) |
| `BETTER_AUTH_SECRET` | 64-hex-char random signing key for HMAC session tokens |
| `NEXT_PUBLIC_APP_URL` | Public HTTPS origin (used for `robots.txt`, `sitemap.xml`, CSRF checks, and canonical SEO URLs) |
| `BETTER_AUTH_URL` | Same public HTTPS origin |
| `EXCEL_MAX_FILE_SIZE_MB` | Optional max `.xlsx` upload size in MB (`1`–`50`, default `10`) |

---

## 4. Installation & Production Build

```powershell
npm ci
npx tsc --noEmit
npm run build
npm run start
```

The production server listens on port `3000` by default (override with `PORT=3000`).

---

## 5. Production Deployment Checklist

- **HTTPS Termination:** Terminate TLS at Nginx/Caddy/IIS and forward `Host`, `X-Forwarded-Proto`, and `X-Forwarded-Host` so `SESSION_COOKIE_OPTIONS.secure` (`NODE_ENV === "production"`) and CSRF same-origin validation work correctly.
- **Process Manager:** Run `next start` under **PM2**, **systemd**, or **Windows Service (NSSM)** with auto-restart enabled.
- **SQL Server Hardening:** Restrict port `1433` to the app server subnet only; disable `sa` login; use TLS certificate validation (`trustServerCertificate=false`) in production.
- **Rate Limiting Note:** The built-in rate limiter (`src/lib/rate-limit.ts`) is in-memory per Node process. If running multiple replicas behind a load balancer, replace it with a shared Redis store.
- **Monitoring & Error Logging:** Forward stdout/stderr logs (including `[V1_API_ERROR]`, `[SITEMAP_ERROR]`, and Next.js runtime errors) to your log aggregator and monitor `dbo.AuditLogs` for anomalous auth/tenant events.

---

## 6. Automated Database Backup & Recovery

Schedule `database/07_backup_database.sql` daily using **SQL Server Agent** or **Windows Task Scheduler**:

```powershell
# Example Windows Task Scheduler command (daily at 02:00 AM)
sqlcmd -S "localhost\SQLEXPRESS" -E -b -i "C:\path\to\app\database\07_backup_database.sql"
```

- `BACKUP DATABASE ... WITH COMPRESSION, CHECKSUM` writes a timestamped `.bak` file.
- `RESTORE VERIFYONLY ... WITH CHECKSUM` immediately verifies backup integrity.
- Test restoring into a separate staging database (`MedStorePlatformDb_RestoreTest`) quarterly.
- Copy `.bak` files off-host (e.g., encrypted object storage) with a 30-day retention policy.

---

## 7. Key Application Routes

- `/` — Platform landing page
- `/login` & `/change-password` — Authentication portal
- `/admin/*` — Super Admin SaaS dashboard
- `/store` & `/store/inventory|imports|categories|staff|reports|settings` — Medical Store Admin / Staff portal
- `/store/[slug]` — Public SEO-friendly storefront (no login required)
- `/robots.txt` & `/sitemap.xml` — Dynamic SEO discovery files
- `docs/medverify-inventory-template.xlsx` — Ready-to-distribute 10-column Excel import template
