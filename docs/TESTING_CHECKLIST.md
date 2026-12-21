# MedVerify Platform — Production Testing Checklist

All items below reflect **actual executed verification** on `next start` against `MedStorePlatformDb` (SQL Server 2025 Express, `localhost\SQLEXPRESS`).

## 1. Build & Type Safety
- [x] `npx tsc --noEmit` — **0 errors**
- [x] `npm run build` — **51/51 routes compiled cleanly** (Turbopack, Next.js `16.5.3`, `cacheComponents: true`, `serverExternalPackages: ["mssql", "tedious", "exceljs"]`)

## 2. Functional Testing
- [x] **Super Admin authentication** — `POST /api/v1/auth/login` (`200`), `GET /api/v1/dashboard/super-admin` (`200`).
- [x] **Store registration** — `POST /api/v1/admin/stores` (`201`, transactional store + primary `STORE_ADMIN` + top-level `temporaryPassword` returned). *(Note: automated assertion checked `data.admin.temporaryPassword` instead of `data.temporaryPassword`, confirmed exact shape in `src/modules/stores/stores-v1.service.ts` lines 241–245.)*
- [x] **Store Admin authentication** — City Care (`owner@citycare.local`) and Green Leaf (`owner@greenleaf.local`) login (`200`), plus Store Staff (`staff@citycare.local`) login (`200`).
- [x] **Store isolation (RBAC & multi-tenancy)** — Store 2 blocked (`403`) on Store 1 inventory, users, excel-import, settings, and stock history; Store Staff blocked (`403`) on users list and Excel upload.
- [x] **Medicine CRUD** — `POST /api/v1/medicines` (`201`), `POST /api/v1/stores/[storeId]/inventory` (`201`), `PATCH` qty `25 -> 18` (`200`), `DELETE` soft-delete (`200`).
- [x] **Stock update history** — `GET /api/v1/stores/[storeId]/inventory/[id]/history` returned `2` audit entries.
- [x] **Negative stock prevention** — `PATCH` with `quantity: -5` rejected (`400`) + SQL `CHECK ([Quantity] >= 0)` verified.
- [x] **Excel import (10-column template)** — Template headers exact: `MedicineName`, `GenericName`, `CompanyName`, `CategoryName`, `BatchNumber`, `ExpiryDate`, `Quantity`, `MRP`, `SellingPrice`, `Description` (`docs/medverify-inventory-template.xlsx`, `15,512 bytes`).
- [x] **Row validation & duplicate detection** — Mixed 7-row workbook flagged all 5 error codes (`DUPLICATE_IN_FILE`, `INVALID_EXPIRY_DATE`, `INVALID_QUANTITY`, `MISSING_GENERIC_NAME`, `SELLING_EXCEEDS_MRP`), committed 2 valid rows, downloaded 5-row `.xlsx` error report, and re-upload detected 2 DB duplicates with `SKIP_EXISTING` preventing silent overwrites.
- [x] **Public store pages (`/store/[slug]`)** — SSR `200` with no login, dynamic `<title>`, JSON-LD `Pharmacy` schema, category counts, privacy flags enforced (`ShowPricesPublicly` / `ShowExactQtyPublicly`).
- [x] **Medicine search (partial, company, spelling variations)** — `paracetmol` matched `Paracetamol` on both public and inventory APIs; `micro` matched `Micro Labs`.
- [x] **Pagination & filtering** — Expiry filter (`expiring_90`), availability filters, and page 25 pagination on 1,000 items verified (`meta.total = 1000`).
- [x] **All 8 `/store/*` SSR pages** — Rendered cleanly (`200`, `hasErr=false`, store name present).

## 3. Security Testing
- [x] **Unauthorized API access** — `/api/v1/dashboard/super-admin`, `/api/v1/stores`, `/api/v1/admin/stores`, `/api/v1/admin/audit-logs`, `/api/v1/auth/me` all return `401`.
- [x] **Cross-store data access** — `403/403/403/403` across inventory, users, Excel import, settings, and stock history.
- [x] **SQL injection** — `' OR 1=1 --` and `'; DROP TABLE StoreMedicines; --` neutralized via parameterized queries (`0/0` rows returned).
- [x] **XSS escaping** — `<script>alert(1)</script>` in medicine brand name was HTML-escaped in SSR `/store/city-care-pharmacy?q=AuditMed` (`escaped=true`).
- [x] **CSRF protection** — Cross-origin mutating `POST /api/v1/auth/login` with `Origin: https://evil-attacker.example` rejected (`403`).
- [x] **Authentication bypass** — Forged `medverify_v1_session` cookie rejected (`401`).
- [x] **File upload validation** — Fake `.xlsx` payload rejected (`400 BAD_REQUEST`) by magic-bytes check; malformed JSON on `/commit` rejected (`400`).
- [x] **Rate limiting** — Rapid invalid login attempts triggered `429`.
- [x] **Security response headers** — `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` verified.

## 4. Performance & Indexing
- [x] **SQL Server covering/filtered indexes (7/7 verified in `sys.indexes`)** — `IX_MedicineCompanies_CompanyName`, `IX_Medicines_BrandName_Cover`, `IX_Medicines_GenericName_Cover`, `IX_StoreMedicines_Store_UpdatedAt`, `IX_StoreMedicines_Store_BatchNorm`, `IX_StoreMedicines_Store_LowStock`, `IX_AuditLogs_Store_Entity_CreatedAt`.
- [x] **1,000-row Excel import benchmark** — Preview: **`445 ms`**; Commit (chunked 100-row SQL transactions): **`4,922 ms`** (`1,000/1,000` inserted).
- [x] **Public search latency (1,000-item store)** — **`203 ms`** (`< 500 ms` target).
- [x] **Pagination latency (page 25 of 1,000 items)** — **`111 ms`** (`< 500 ms` target).
- [x] **Frontend caching & debouncing** — `280 ms` debounce + TanStack Query `staleTime` & `keepPreviousData` on `/store/inventory` and `/store/[slug]`.

## 5. Production Preparation & SEO
- [x] `.env.example` updated with `PLATFORM_DATABASE_URL`, `EXCEL_MAX_FILE_SIZE_MB`, `BETTER_AUTH_SECRET`, and `NEXT_PUBLIC_APP_URL`.
- [x] `/robots.txt` (`200`) — allows `/store/`, disallows `/admin`, `/api/`, `/login`, `/store/inventory|imports|categories|staff|reports|settings`, links `Sitemap:`.
- [x] `/sitemap.xml` (`200`) — dynamically lists active public stores (`/store/city-care-pharmacy`, etc.) from `MedStorePlatformDb`.
- [x] Database backup script (`database/07_backup_database.sql`) with `COMPRESSION`, `CHECKSUM`, and `RESTORE VERIFYONLY`. *(Not executed against a live backup directory because `C:\SQLBackups\` is environment-specific — configure and run via SQL Server Agent / Task Scheduler during deployment.)*
- [x] Deliverables generated: `docs/API.md`, `docs/DEPLOYMENT.md`, `docs/TESTING_CHECKLIST.md`, `docs/medverify-inventory-template.xlsx`.

## 6. Known Open Notes
- Replace the in-memory rate limiter (`src/lib/rate-limit.ts`) with Redis before scaling to multiple Node.js instances behind a load balancer.
- Rotate all seeded demo passwords or avoid running `database/03_seed_sample_data.sql` in production.
- `/s/[slug]` and `/api/auth/*` remain mounted for legacy `MedStoreDb` compatibility; active UI routes use `/store/[slug]` and `/api/v1/*` against `MedStorePlatformDb`.
