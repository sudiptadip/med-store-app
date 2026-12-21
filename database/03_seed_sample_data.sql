SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

-- 1. Roles
MERGE [dbo].[Roles] AS t
USING (VALUES
    (N'SUPER_ADMIN', N'Super Admin',  N'Platform operator who registers and manages all medical stores.', 1),
    (N'STORE_ADMIN', N'Store Admin',  N'Primary owner/admin of a medical store managing staff and inventory.', 1),
    (N'STORE_STAFF', N'Store Staff',  N'Pharmacist or clerk managing store medicines and Excel uploads.', 1)
) AS s ([RoleCode], [RoleName], [Description], [IsSystemRole])
ON t.[RoleCode] = s.[RoleCode]
WHEN NOT MATCHED THEN
    INSERT ([RoleCode], [RoleName], [Description], [IsSystemRole])
    VALUES (s.[RoleCode], s.[RoleName], s.[Description], s.[IsSystemRole]);

DECLARE @RoleSuperAdmin UNIQUEIDENTIFIER = (SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'SUPER_ADMIN');
DECLARE @RoleStoreAdmin UNIQUEIDENTIFIER = (SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'STORE_ADMIN');
DECLARE @RoleStoreStaff UNIQUEIDENTIFIER = (SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'STORE_STAFF');

-- 2. Users
IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] = N'superadmin@medrx.local')
    INSERT INTO [dbo].[Users] ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified])
    VALUES (N'Platform Super Admin', N'superadmin@medrx.local', N'+91 90000 00001', N'PLACEHOLDER_SCRYPT_HASH_SUPERADMIN', 1);

DECLARE @SuperAdminId UNIQUEIDENTIFIER = (SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = N'superadmin@medrx.local');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] = N'owner@citycare.local')
    INSERT INTO [dbo].[Users] ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [MustChangePassword], [CreatedByUserId])
    VALUES (N'Dr. Rajesh Verma', N'owner@citycare.local', N'+91 98765 43210', N'PLACEHOLDER_SCRYPT_HASH_STORE1', 1, 0, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] = N'staff@citycare.local')
    INSERT INTO [dbo].[Users] ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [MustChangePassword], [CreatedByUserId])
    VALUES (N'Anita Sharma', N'staff@citycare.local', N'+91 98765 43211', N'PLACEHOLDER_SCRYPT_HASH_STAFF1', 1, 1, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] = N'owner@greenleaf.local')
    INSERT INTO [dbo].[Users] ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [MustChangePassword], [CreatedByUserId])
    VALUES (N'Vikram Nair', N'owner@greenleaf.local', N'+91 98765 55500', N'PLACEHOLDER_SCRYPT_HASH_STORE2', 1, 1, @SuperAdminId);

DECLARE @Store1AdminId UNIQUEIDENTIFIER = (SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = N'owner@citycare.local');
DECLARE @Store1StaffId UNIQUEIDENTIFIER = (SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = N'staff@citycare.local');
DECLARE @Store2AdminId UNIQUEIDENTIFIER = (SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = N'owner@greenleaf.local');

-- 3. UserRoles
IF NOT EXISTS (SELECT 1 FROM [dbo].[UserRoles] WHERE [UserId] = @SuperAdminId AND [RoleId] = @RoleSuperAdmin)
    INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId]) VALUES (@SuperAdminId, @RoleSuperAdmin, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[UserRoles] WHERE [UserId] = @Store1AdminId AND [RoleId] = @RoleStoreAdmin)
    INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId]) VALUES (@Store1AdminId, @RoleStoreAdmin, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[UserRoles] WHERE [UserId] = @Store1StaffId AND [RoleId] = @RoleStoreStaff)
    INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId]) VALUES (@Store1StaffId, @RoleStoreStaff, @Store1AdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[UserRoles] WHERE [UserId] = @Store2AdminId AND [RoleId] = @RoleStoreAdmin)
    INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId]) VALUES (@Store2AdminId, @RoleStoreAdmin, @SuperAdminId);

-- 4. MedicalStores
IF NOT EXISTS (SELECT 1 FROM [dbo].[MedicalStores] WHERE [Slug] = N'city-care-pharmacy')
    INSERT INTO [dbo].[MedicalStores]
        ([StoreName], [Slug], [LicenseNumber], [Phone], [Email], [AddressLine1], [City], [State], [PostalCode], [OpeningHours], [ShowPricesPublicly], [ShowExactQtyPublicly], [CreatedByUserId], [UpdatedByUserId])
    VALUES
        (N'City Care Pharmacy', N'city-care-pharmacy', N'DL-20B-2026-0091', N'+91 98765 43210', N'contact@citycare.local', N'42 MG Road', N'Bengaluru', N'Karnataka', N'560001', N'Mon-Sun: 8:00 AM - 10:00 PM', 1, 0, @SuperAdminId, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[MedicalStores] WHERE [Slug] = N'green-leaf-medicals')
    INSERT INTO [dbo].[MedicalStores]
        ([StoreName], [Slug], [LicenseNumber], [Phone], [Email], [AddressLine1], [City], [State], [PostalCode], [OpeningHours], [ShowPricesPublicly], [ShowExactQtyPublicly], [CreatedByUserId], [UpdatedByUserId])
    VALUES
        (N'Green Leaf Medicals', N'green-leaf-medicals', N'DL-20B-2026-0142', N'+91 98765 55500', N'help@greenleaf.local', N'18 100 Feet Road, Indiranagar', N'Bengaluru', N'Karnataka', N'560038', N'Mon-Sun: 9:00 AM - 11:00 PM', 1, 1, @SuperAdminId, @SuperAdminId);

DECLARE @Store1Id UNIQUEIDENTIFIER = (SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = N'city-care-pharmacy');
DECLARE @Store2Id UNIQUEIDENTIFIER = (SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = N'green-leaf-medicals');

-- 5. StoreUsers
IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreUsers] WHERE [StoreId] = @Store1Id AND [UserId] = @Store1AdminId)
    INSERT INTO [dbo].[StoreUsers] ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [AddedByUserId])
    VALUES (@Store1Id, @Store1AdminId, N'OWNER', 1, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreUsers] WHERE [StoreId] = @Store1Id AND [UserId] = @Store1StaffId)
    INSERT INTO [dbo].[StoreUsers] ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [AddedByUserId])
    VALUES (@Store1Id, @Store1StaffId, N'PHARMACIST', 0, @Store1AdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreUsers] WHERE [StoreId] = @Store2Id AND [UserId] = @Store2AdminId)
    INSERT INTO [dbo].[StoreUsers] ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [AddedByUserId])
    VALUES (@Store2Id, @Store2AdminId, N'OWNER', 1, @SuperAdminId);

-- 6. MedicineCategories
MERGE [dbo].[MedicineCategories] AS t
USING (VALUES
    (N'Pain & Fever',   N'pain-fever',   N'Analgesics and antipyretics'),
    (N'Antibiotics',    N'antibiotics',  N'Prescription antibacterial medicines'),
    (N'Digestive Care', N'digestive',    N'Antacids, PPIs, and GI care'),
    (N'Allergy',        N'allergy',      N'Antihistamines and anti-allergic drugs'),
    (N'Diabetes',       N'diabetes',     N'Antidiabetic medications')
) AS s ([CategoryName], [Slug], [Description])
ON t.[Slug] = s.[Slug]
WHEN NOT MATCHED THEN
    INSERT ([CategoryName], [Slug], [Description], [CreatedByUserId], [UpdatedByUserId])
    VALUES (s.[CategoryName], s.[Slug], s.[Description], @SuperAdminId, @SuperAdminId);

DECLARE @CatPain UNIQUEIDENTIFIER = (SELECT [CategoryId] FROM [dbo].[MedicineCategories] WHERE [Slug] = N'pain-fever');
DECLARE @CatAbx  UNIQUEIDENTIFIER = (SELECT [CategoryId] FROM [dbo].[MedicineCategories] WHERE [Slug] = N'antibiotics');
DECLARE @CatGI   UNIQUEIDENTIFIER = (SELECT [CategoryId] FROM [dbo].[MedicineCategories] WHERE [Slug] = N'digestive');
DECLARE @CatDia  UNIQUEIDENTIFIER = (SELECT [CategoryId] FROM [dbo].[MedicineCategories] WHERE [Slug] = N'diabetes');

-- 7. MedicineCompanies
MERGE [dbo].[MedicineCompanies] AS t
USING (VALUES
    (N'Micro Labs',              N'micro-labs',  N'MLAB', N'India'),
    (N'Alembic Pharmaceuticals', N'alembic',     N'ALMB', N'India'),
    (N'Alkem Laboratories',      N'alkem',       N'ALKM', N'India'),
    (N'GSK',                     N'gsk',         N'GSK',  N'United Kingdom'),
    (N'USV',                     N'usv',         N'USV',  N'India')
) AS s ([CompanyName], [Slug], [ShortCode], [Country])
ON t.[Slug] = s.[Slug]
WHEN NOT MATCHED THEN
    INSERT ([CompanyName], [Slug], [ShortCode], [Country], [CreatedByUserId], [UpdatedByUserId])
    VALUES (s.[CompanyName], s.[Slug], s.[ShortCode], s.[Country], @SuperAdminId, @SuperAdminId);

DECLARE @CompMicro   UNIQUEIDENTIFIER = (SELECT [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [Slug] = N'micro-labs');
DECLARE @CompAlembic UNIQUEIDENTIFIER = (SELECT [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [Slug] = N'alembic');
DECLARE @CompAlkem   UNIQUEIDENTIFIER = (SELECT [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [Slug] = N'alkem');
DECLARE @CompGSK     UNIQUEIDENTIFIER = (SELECT [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [Slug] = N'gsk');
DECLARE @CompUSV     UNIQUEIDENTIFIER = (SELECT [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [Slug] = N'usv');

-- 8. Medicines
IF NOT EXISTS (SELECT 1 FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'dolo 650|650 mg|tablet|strip of 15')
    INSERT INTO [dbo].[Medicines] ([BrandName],[GenericName],[CategoryId],[CompanyId],[DosageForm],[Strength],[PackSize],[Barcode],[NormalizedKey],[RequiresPrescription],[CreatedByUserId],[UpdatedByUserId])
    VALUES (N'Dolo 650', N'Paracetamol', @CatPain, @CompMicro, N'Tablet', N'650 mg', N'Strip of 15', N'8901234500011', N'dolo 650|650 mg|tablet|strip of 15', 0, @SuperAdminId, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'azithral 500|500 mg|tablet|strip of 5')
    INSERT INTO [dbo].[Medicines] ([BrandName],[GenericName],[CategoryId],[CompanyId],[DosageForm],[Strength],[PackSize],[Barcode],[NormalizedKey],[RequiresPrescription],[CreatedByUserId],[UpdatedByUserId])
    VALUES (N'Azithral 500', N'Azithromycin', @CatAbx, @CompAlembic, N'Tablet', N'500 mg', N'Strip of 5', N'8901234500028', N'azithral 500|500 mg|tablet|strip of 5', 1, @SuperAdminId, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'pan-d|40 mg/30 mg|capsule|strip of 15')
    INSERT INTO [dbo].[Medicines] ([BrandName],[GenericName],[CategoryId],[CompanyId],[DosageForm],[Strength],[PackSize],[Barcode],[NormalizedKey],[RequiresPrescription],[CreatedByUserId],[UpdatedByUserId])
    VALUES (N'Pan-D', N'Pantoprazole + Domperidone', @CatGI, @CompAlkem, N'Capsule', N'40 mg/30 mg', N'Strip of 15', N'8901234500035', N'pan-d|40 mg/30 mg|capsule|strip of 15', 1, @SuperAdminId, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'augmentin 625 duo|625 mg|tablet|strip of 10')
    INSERT INTO [dbo].[Medicines] ([BrandName],[GenericName],[CategoryId],[CompanyId],[DosageForm],[Strength],[PackSize],[Barcode],[NormalizedKey],[RequiresPrescription],[CreatedByUserId],[UpdatedByUserId])
    VALUES (N'Augmentin 625 Duo', N'Amoxicillin + Clavulanic Acid', @CatAbx, @CompGSK, N'Tablet', N'625 mg', N'Strip of 10', N'8901234500042', N'augmentin 625 duo|625 mg|tablet|strip of 10', 1, @SuperAdminId, @SuperAdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'glycomet-gp 2|2 mg/500 mg|tablet|strip of 15')
    INSERT INTO [dbo].[Medicines] ([BrandName],[GenericName],[CategoryId],[CompanyId],[DosageForm],[Strength],[PackSize],[Barcode],[NormalizedKey],[RequiresPrescription],[CreatedByUserId],[UpdatedByUserId])
    VALUES (N'Glycomet-GP 2', N'Glimepiride + Metformin', @CatDia, @CompUSV, N'Tablet', N'2 mg/500 mg', N'Strip of 15', N'8901234500059', N'glycomet-gp 2|2 mg/500 mg|tablet|strip of 15', 1, @SuperAdminId, @SuperAdminId);

DECLARE @MedDolo UNIQUEIDENTIFIER = (SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'dolo 650|650 mg|tablet|strip of 15');
DECLARE @MedAz   UNIQUEIDENTIFIER = (SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'azithral 500|500 mg|tablet|strip of 5');
DECLARE @MedPanD UNIQUEIDENTIFIER = (SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'pan-d|40 mg/30 mg|capsule|strip of 15');
DECLARE @MedAug  UNIQUEIDENTIFIER = (SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'augmentin 625 duo|625 mg|tablet|strip of 10');
DECLARE @MedGly  UNIQUEIDENTIFIER = (SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = N'glycomet-gp 2|2 mg/500 mg|tablet|strip of 15');

-- 9. MedicineExcelUploads + MedicineExcelUploadErrors
DECLARE @Upload1Id UNIQUEIDENTIFIER;
SELECT @Upload1Id = [UploadId] FROM [dbo].[MedicineExcelUploads] WHERE [StoreId] = @Store1Id AND [FileName] = N'dec-2026-stock.xlsx';

IF @Upload1Id IS NULL
BEGIN
    SET @Upload1Id = NEWID();
    INSERT INTO [dbo].[MedicineExcelUploads]
        ([UploadId],[StoreId],[UploadedByUserId],[FileName],[FileSizeBytes],[ImportMode],[Status],[TotalRows],[InsertedCount],[UpdatedCount],[SkippedCount],[ErrorCount],[StartedAt],[CompletedAt])
    VALUES
        (@Upload1Id, @Store1Id, @Store1StaffId, N'dec-2026-stock.xlsx', 48210, N'UPSERT', N'PARTIAL', 5, 4, 0, 0, 1, SYSUTCDATETIME(), SYSUTCDATETIME());

    INSERT INTO [dbo].[MedicineExcelUploadErrors]
        ([UploadId],[StoreId],[RowNumber],[ColumnName],[ErrorCode],[ErrorMessage],[RawRowJson])
    VALUES
        (@Upload1Id, @Store1Id, 6, N'Quantity', N'INVALID_QUANTITY', N'Quantity must be a whole number >= 0.', N'{"BrandName":"Unknown Tab","Quantity":"-5"}');
END

-- 10. StoreMedicines
IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store1Id AND [MedicineId] = @MedDolo AND [BatchNumberNorm] = N'DL26A01')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[LastUploadId],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store1Id, @MedDolo, N'CC-001A', N'DL26A01', '2027-08-31', 45, 20, 34.50, 31.00, 1, N'A-01', @Upload1Id, @Store1StaffId, @Store1StaffId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store1Id AND [MedicineId] = @MedDolo AND [BatchNumberNorm] = N'DL26B09')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[LastUploadId],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store1Id, @MedDolo, N'CC-001B', N'DL26B09', '2028-11-30', 120, 20, 34.50, 32.00, 1, N'A-02', @Upload1Id, @Store1StaffId, @Store1StaffId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store1Id AND [MedicineId] = @MedAz AND [BatchNumberNorm] = N'AZ26-14')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[LastUploadId],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store1Id, @MedAz, N'CC-002', N'AZ26-14', '2027-11-30', 8, 12, 132.00, 120.00, 1, N'B-04', @Upload1Id, @Store1StaffId, @Store1StaffId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store1Id AND [MedicineId] = @MedGly AND [BatchNumberNorm] = N'GM26-08')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[LastUploadId],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store1Id, @MedGly, N'CC-003', N'GM26-08', '2028-02-28', 0, 10, 165.00, 150.00, 0, N'D-01', @Upload1Id, @Store1StaffId, @Store1StaffId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store2Id AND [MedicineId] = @MedDolo AND [BatchNumberNorm] = N'GL-DOLO-77')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store2Id, @MedDolo, N'GL-101', N'GL-DOLO-77', '2028-05-31', 200, 25, 34.50, 29.50, 1, N'R1-S2', @Store2AdminId, @Store2AdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store2Id AND [MedicineId] = @MedPanD AND [BatchNumberNorm] = N'PD-26-41')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store2Id, @MedPanD, N'GL-102', N'PD-26-41', '2028-09-30', 60, 15, 215.00, 195.00, 1, N'R2-S4', @Store2AdminId, @Store2AdminId);

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] WHERE [StoreId] = @Store2Id AND [MedicineId] = @MedAug AND [BatchNumberNorm] = N'AG-26-52')
    INSERT INTO [dbo].[StoreMedicines]
        ([StoreId],[MedicineId],[StoreSku],[BatchNumber],[ExpiryDate],[Quantity],[LowStockThreshold],[MRP],[SellingPrice],[IsAvailable],[RackLocation],[CreatedByUserId],[UpdatedByUserId])
    VALUES
        (@Store2Id, @MedAug, N'GL-103', N'AG-26-52', '2027-12-31', 30, 10, 223.00, 200.00, 1, N'R3-S1', @Store2AdminId, @Store2AdminId);

-- 11. AuditLogs
IF NOT EXISTS (SELECT 1 FROM [dbo].[AuditLogs] WHERE [Action] = N'STORE_CREATED' AND [EntityId] = CAST(@Store1Id AS NVARCHAR(64)))
    INSERT INTO [dbo].[AuditLogs] ([StoreId],[ActorUserId],[ActorRoleCode],[Action],[EntityType],[EntityId],[NewValuesJson],[IpAddress])
    VALUES (@Store1Id, @SuperAdminId, N'SUPER_ADMIN', N'STORE_CREATED', N'MedicalStores', CAST(@Store1Id AS NVARCHAR(64)), N'{"Slug":"city-care-pharmacy"}', N'127.0.0.1');

IF NOT EXISTS (SELECT 1 FROM [dbo].[AuditLogs] WHERE [Action] = N'EXCEL_UPLOAD_COMPLETED' AND [EntityId] = CAST(@Upload1Id AS NVARCHAR(64)))
    INSERT INTO [dbo].[AuditLogs] ([StoreId],[ActorUserId],[ActorRoleCode],[Action],[EntityType],[EntityId],[NewValuesJson],[IpAddress])
    VALUES (@Store1Id, @Store1StaffId, N'STORE_STAFF', N'EXCEL_UPLOAD_COMPLETED', N'MedicineExcelUploads', CAST(@Upload1Id AS NVARCHAR(64)), N'{"Inserted":4,"Errors":1}', N'127.0.0.1');

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
GO
