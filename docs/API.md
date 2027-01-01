# MedVerify Platform — API Documentation (`/api/v1`) 

All `/api/v1/*` routes return JSON using a standard envelope:

```json
// Success
{ "success": true, "data": ... }

// Paginated Success
{
  "success": true,
  "data": [...],
  "meta": { "page": 1, "pageSize": 20, "total": 100, "totalPages": 5 }
}

// Error
{
  "success": false,
  "error": { "code": "BAD_REQUEST", "message": "...", "fieldErrors": { ... } }
}
```

Authentication uses the HTTP-only cookie `medverify_v1_session` backed by `dbo.UserSessions` (SHA-256 token hash, immediately revocable on logout, password reset, or store suspension). Mutating `/api/v1/*` requests carrying an `Origin` header are protected by same-origin CSRF checks in `src/proxy.ts`.

---

## 1. Authentication (`/api/v1/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Public (rate-limited: 20/min IP, 5/min IP+email) | Authenticate with `{ email, password }`. Sets `medverify_v1_session`. |
| `POST` | `/api/v1/auth/logout` | Session | Revokes current session in `dbo.UserSessions` and clears cookie. |
| `GET` | `/api/v1/auth/me` | Session | Returns authenticated user, roles, store memberships, and effective permissions. |
| `POST` | `/api/v1/auth/change-password` | Session | Updates password (`scrypt$v1`) and revokes other sessions. |
| `GET` | `/api/v1/auth/sessions` | Session | Lists active sessions for the current user. |
| `DELETE` | `/api/v1/auth/sessions` | Session | Revokes all active sessions except the current session. |

---

## 2. Super Admin (`/api/v1/admin` & `/api/v1/dashboard/super-admin`)

Requires `SUPER_ADMIN` role (`401`/`403` otherwise).

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/dashboard/super-admin` | Platform KPIs (total/active/inactive stores, medicines, inventory records, recent registrations). |
| `GET` | `/api/v1/admin/stores` | Paginated list of all medical stores (`q`, `city`, `isActive`, `sortBy`, `sortDir`, `page`, `pageSize`). |
| `POST` | `/api/v1/admin/stores` | Transactional store + primary `STORE_ADMIN` creation. Returns `{ store, admin, temporaryPassword }`. |
| `POST` | `/api/v1/admin/stores/[storeId]/reset-admin-password` | Resets primary store admin password, sets `MustChangePassword = 1`, and revokes all active sessions. |
| `GET` | `/api/v1/admin/users` | Paginated list of platform and store users. |
| `GET` | `/api/v1/admin/reports` | Aggregated platform reporting metrics. |
| `GET` | `/api/v1/admin/audit-logs` | Paginated platform audit logs (`storeId`, `actorUserId`, `action`, `entityType`, `page`, `pageSize`). |

---

## 3. Medical Stores & Staff (`/api/v1/stores`)

Store-scoped routes enforce tenant isolation via `requireStoreAccess()` — a store user can never access another store's `storeId` (`403`).

| Method | Endpoint | Auth / Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/stores` | Session | Lists stores accessible to the actor (all for `SUPER_ADMIN`, assigned stores for store users). |
| `GET` | `/api/v1/stores/[storeId]` | Store access | Returns store details, privacy toggles, and aggregate counts. |
| `PATCH` | `/api/v1/stores/[storeId]` | `store:update_settings` | Updates store profile & visibility flags. Only `SUPER_ADMIN` may change `slug` or `isActive`. |
| `DELETE` | `/api/v1/stores/[storeId]` | `SUPER_ADMIN` | Soft-deletes a store. |
| `PATCH` | `/api/v1/stores/[storeId]/status` | `SUPER_ADMIN` | Activates or deactivates a store and revokes sessions when suspended. |
| `GET` | `/api/v1/dashboard/stores/[storeId]` | Store access | Store KPIs (`TotalBatches`, `UniqueMedicines`, `InStockBatches`, `LowStockBatches`, `OutOfStockBatches`, `ExpiredBatches`, `ExpiringIn90Days`, `ActiveStaffCount`), alerts, recent uploads, and recent updates. |
| `GET` | `/api/v1/stores/[storeId]/users` | `staff:read` | Lists staff accounts & permission flags (`CanUpdateStock`, `CanUploadExcel`, `CanManageSettings`, `CanManageUsers`). |
| `POST` | `/api/v1/stores/[storeId]/users` | `staff:manage` | Creates a staff user in this store and returns a one-time `temporaryPassword`. |
| `PATCH` | `/api/v1/stores/[storeId]/users/[userId]` | `staff:manage` | Updates designation, explicit permission flags, or active status. |
| `DELETE` | `/api/v1/stores/[storeId]/users/[userId]` | `staff:manage` | Deactivates membership and revokes active sessions (cannot remove primary admin). |
| `POST` | `/api/v1/stores/[storeId]/users/[userId]/reset-password` | `staff:manage` | Generates a temporary password and revokes active sessions. |

---

## 4. Master Medicines, Categories & Companies

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/medicines` | Session | Search/paginate global master catalog (`q`, `categoryId`, `companyId`, `requiresPrescription`). |
| `POST` | `/api/v1/medicines` | Session (`SUPER_ADMIN` / permitted) | Create master catalog medicine. |
| `GET` / `PATCH` / `DELETE` | `/api/v1/medicines/[medicineId]` | Session (`SUPER_ADMIN` for mutate) | Read, update, or soft-delete master medicine. |
| `GET` / `POST` | `/api/v1/medicine-categories` | Session / `SUPER_ADMIN` | List or create medicine categories. |
| `GET` / `PATCH` / `DELETE` | `/api/v1/medicine-categories/[categoryId]` | Session / `SUPER_ADMIN` | Read, update, or deactivate category. |
| `GET` / `POST` | `/api/v1/medicine-companies` | Session / `SUPER_ADMIN` | List or create pharmaceutical companies. |
| `GET` / `PATCH` / `DELETE` | `/api/v1/medicine-companies/[companyId]` | Session / `SUPER_ADMIN` | Read, update, or deactivate company. |

---

## 5. Store Inventory (`/api/v1/stores/[storeId]/inventory`)

| Method | Endpoint | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/stores/[storeId]/inventory` | `inventory:read` | Paginated, sorted inventory search (`q` with partial/case-insensitive/spelling-variant matching on brand, generic, company, batch, SKU; `categoryId`; `availability`; `expiry`: `all` \| `expired` \| `expiring_30` \| `expiring_90`). Includes `IsExpired` and `AvailabilityStatus`. |
| `POST` | `/api/v1/stores/[storeId]/inventory` | `inventory:create` | Adds a batch record (enforces non-negative `quantity` and `sellingPrice <= mrp`). |
| `GET` | `/api/v1/stores/[storeId]/inventory/[storeMedicineId]` | Store access | Fetches single batch record. |
| `PATCH` | `/api/v1/stores/[storeId]/inventory/[storeMedicineId]` | `inventory:update_stock` | Updates stock, batch, expiry, pricing, or availability (writes audit log entry). |
| `DELETE` | `/api/v1/stores/[storeId]/inventory/[storeMedicineId]` | `inventory:delete` | Soft-deletes batch record. |
| `GET` | `/api/v1/stores/[storeId]/inventory/[storeMedicineId]/history` | `inventory:read` | Returns up to 50 audit-log stock change events (`actor`, `oldQuantity`, `newQuantity`, `quantityDelta`, `createdAt`). |

---

## 6. Excel Bulk Import (`/api/v1/stores/[storeId]/excel-import`)

Template columns (`.xlsx`, exact order): `MedicineName`, `GenericName`, `CompanyName`, `CategoryName`, `BatchNumber`, `ExpiryDate`, `Quantity`, `MRP`, `SellingPrice`, `Description`.

| Method | Endpoint | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/stores/[storeId]/excel-import/template` | Store access | Downloads the 10-column `.xlsx` template with instructions sheet. |
| `GET` | `/api/v1/stores/[storeId]/excel-import` | Store access | Paginated upload history (`TotalRows`, `InsertedCount`, `UpdatedCount`, `SkippedCount`, `ErrorCount`, `Status`). |
| `POST` | `/api/v1/stores/[storeId]/excel-import` | `excel:upload` (10/min rate limit) | Uploads `multipart/form-data` `.xlsx` file (`file` field). Validates extension, ZIP magic bytes, configurable size (`EXCEL_MAX_FILE_SIZE_MB`), row rules, `SellingPrice <= MRP`, in-file duplicates, and DB duplicates. Returns preview with `insertCount`, `updateCount`, `errorCount`, `duplicateRowsInFile`. |
| `GET` | `/api/v1/stores/[storeId]/excel-import/[uploadId]` | Store access | Returns batch metadata and row-level errors. |
| `POST` | `/api/v1/stores/[storeId]/excel-import/[uploadId]/commit` | `excel:upload` | Commits staged preview in 100-row chunked SQL transactions. Optional JSON body: `{ "duplicateStrategy": "SKIP_EXISTING" | "UPDATE_EXISTING" | "REPLACE_STOCK" }` (defaults to `SKIP_EXISTING` so records are never silently overwritten). |
| `GET` | `/api/v1/stores/[storeId]/excel-import/[uploadId]/errors` | Store access | Downloads `.xlsx` error report with formula-injection sanitization. |

---

## 7. Public Storefront API (`/api/v1/public/stores`)

No authentication required. Rate-limited per slug + IP (90 req/min). Exposes **only** approved public fields — never exposes `StoreId`, `OwnerName`, `Email`, `LicenseNumber`, `GstNumber`, `BatchNumber`, `ExpiryDate`, `RackLocation`, or `InternalNotes`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/public/stores/[slug]` | Public store profile (name, address, phone, opening hours, privacy flags, categories with counts, `totalMedicines`). |
| `GET` | `/api/v1/public/stores/[slug]/medicines` | Search/filter/paginate medicines (`q` with pharma spelling variations, `category`, `inStockOnly`, `sortBy`: `brandName` \| `sellingPrice`, `sortDir`, `page`, `pageSize` max 50). Returns `availabilityStatus` (`IN_STOCK` \| `LIMITED_STOCK` \| `OUT_OF_STOCK` \| `UNKNOWN`). Hides prices unless `ShowPricesPublicly = 1` and exact qty unless `ShowExactQtyPublicly = 1`. |
