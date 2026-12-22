-- ============================================================================
-- Seed 10: Demo compliance storefront data ("PARUL MEDICAL STORE") +
-- enrich existing demo stores with Pharmacist, Licences, GSTIN, and PTR data.
-- Idempotent: safe to re-run multiple times.
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

DECLARE @SuperAdminId UNIQUEIDENTIFIER = (SELECT TOP 1 [UserId] FROM [dbo].[Users] WHERE [Email] = N'superadmin@medrx.local');
IF @SuperAdminId IS NULL
    SET @SuperAdminId = (SELECT TOP 1 [UserId] FROM [dbo].[Users] ORDER BY [CreatedAt] ASC);

DECLARE @RoleStoreAdmin UNIQUEIDENTIFIER = (SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'STORE_ADMIN');

-- 1. Seed demo Store Admin user for Parul Medical Store (placeholder hash; reset password via admin portal if needed)
IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] = N'owner@parulmedical.demo')
    INSERT INTO [dbo].[Users] ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [MustChangePassword], [CreatedByUserId])
    VALUES (N'Dilip Kumar Verma', N'owner@parulmedical.demo', N'+91 93545 50841', N'PLACEHOLDER_SCRYPT_HASH_PARUL_DEMO', 1, 1, @SuperAdminId);

DECLARE @ParulAdminId UNIQUEIDENTIFIER = (SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = N'owner@parulmedical.demo');

IF @ParulAdminId IS NOT NULL AND @RoleStoreAdmin IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM [dbo].[UserRoles] WHERE [UserId] = @ParulAdminId AND [RoleId] = @RoleStoreAdmin)
    INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId])
    VALUES (@ParulAdminId, @RoleStoreAdmin, @SuperAdminId);

-- 2. Seed PARUL MEDICAL STORE demo storefront (matches uploaded screenshots)
IF NOT EXISTS (SELECT 1 FROM [dbo].[MedicalStores] WHERE [Slug] = N'parul-medical-store')
BEGIN
    INSERT INTO [dbo].[MedicalStores] (
        [StoreName], [OwnerName], [Slug], [LogoUrl], [LicenseNumber], [GstNumber],
        [Phone], [Email], [AddressLine1], [AddressLine2], [City], [District], [State], [PostalCode], [Country],
        [OpeningHours], [StoreType], [FirmName], [LicensedPremises], [DisclosureAuthority],
        [PharmacistName], [PharmacistQualification], [PharmacistRegNo], [PharmacistCouncil],
        [PharmacistDutyHours], [PharmacistPhotoUrl],
        [LastStockPublishedAt], [StockWeekOf],
        [IsActive], [IsPublicVisible], [ShowPricesPublicly], [ShowExactQtyPublicly],
        [CreatedByUserId], [UpdatedByUserId]
    )
    VALUES (
        N'PARUL MEDICAL STORE',
        N'Dilip Kumar Verma',
        N'parul-medical-store',
        NULL,
        N'RLF21UP2026015817',
        N'09DBPPP4165Q1ZJ',
        N'93545 50841',
        N'owner@parulmedical.demo',
        N'UNNAT MEDCITY HOSPITAL, SHIVDWAR ROAD GHORAWAL',
        N'Ghorawal',
        N'Ghorawal',
        N'Sonbhadra',
        N'Uttar Pradesh',
        N'231210',
        N'India',
        N'Mon-Sun: 9:00 AM – 9:00 PM',
        N'Hospital / In-patient Pharmacy',
        N'PARUL MEDICAL STORE',
        N'SHIVDWAR ROAD GHORAWAL, GHORAWAL, District-Sonbhadra, State-Uttar Pradesh, India -231210',
        N'Food Safety & Drug Administration, Uttar Pradesh',
        N'Yashoda Maurya',
        N'D.Pharm',
        N'REG/170424/0109632',
        N'Uttar Pradesh State Pharmacy Council',
        N'9:00 AM – 9:00 PM',
        N'/pharmacists/demo-pharmacist.jpg',
        CAST('2026-12-08T07:31:00.000' AS DATETIME2(3)),
        CAST('2026-12-07' AS DATE),
        1, 1, 1, 0,
        @SuperAdminId, @SuperAdminId
    );
END
ELSE
BEGIN
    UPDATE [dbo].[MedicalStores]
    SET [StoreType] = ISNULL([StoreType], N'Hospital / In-patient Pharmacy'),
        [District] = ISNULL([District], N'Sonbhadra'),
        [FirmName] = ISNULL([FirmName], N'PARUL MEDICAL STORE'),
        [LicensedPremises] = ISNULL([LicensedPremises], N'SHIVDWAR ROAD GHORAWAL, GHORAWAL, District-Sonbhadra, State-Uttar Pradesh, India -231210'),
        [DisclosureAuthority] = ISNULL([DisclosureAuthority], N'Food Safety & Drug Administration, Uttar Pradesh'),
        [PharmacistName] = ISNULL([PharmacistName], N'Yashoda Maurya'),
        [PharmacistQualification] = ISNULL([PharmacistQualification], N'D.Pharm'),
        [PharmacistRegNo] = ISNULL([PharmacistRegNo], N'REG/170424/0109632'),
        [PharmacistCouncil] = ISNULL([PharmacistCouncil], N'Uttar Pradesh State Pharmacy Council'),
        [PharmacistDutyHours] = ISNULL([PharmacistDutyHours], N'9:00 AM – 9:00 PM'),
        [PharmacistPhotoUrl] = ISNULL([PharmacistPhotoUrl], N'/pharmacists/demo-pharmacist.jpg'),
        [LastStockPublishedAt] = ISNULL([LastStockPublishedAt], CAST('2026-12-08T07:31:00.000' AS DATETIME2(3))),
        [StockWeekOf] = ISNULL([StockWeekOf], CAST('2026-12-07' AS DATE)),
        [GstNumber] = ISNULL([GstNumber], N'09DBPPP4165Q1ZJ'),
        [LicenseNumber] = ISNULL([LicenseNumber], N'RLF21UP2026015817')
    WHERE [Slug] = N'parul-medical-store';
END

DECLARE @ParulStoreId UNIQUEIDENTIFIER = (SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = N'parul-medical-store');

IF @ParulStoreId IS NOT NULL AND @ParulAdminId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM [dbo].[StoreUsers] WHERE [StoreId] = @ParulStoreId AND [UserId] = @ParulAdminId)
    INSERT INTO [dbo].[StoreUsers] ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [AddedByUserId])
    VALUES (@ParulStoreId, @ParulAdminId, N'OWNER', 1, @SuperAdminId);

-- 3. StoreLicences for Parul Medical Store (Form 21 & Form 20)
IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreLicences] WHERE [StoreId] = @ParulStoreId AND [LicenceNumber] = N'RLF21UP2026015817')
    INSERT INTO [dbo].[StoreLicences] ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
    VALUES (@ParulStoreId, N'RLF21UP2026015817', N'21', N'Dilip Kumar Verma', '2026-01-15', '2031-01-14', N'Active');

IF NOT EXISTS (SELECT 1 FROM [dbo].[StoreLicences] WHERE [StoreId] = @ParulStoreId AND [LicenceNumber] = N'RLF20UP2026015844')
    INSERT INTO [dbo].[StoreLicences] ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
    VALUES (@ParulStoreId, N'RLF20UP2026015844', N'20', N'Dilip Kumar Verma', '2026-01-15', '2031-01-14', N'Active');

-- 4. Enrich existing demo stores with compliance metadata, pharmacist details, logos & licences
UPDATE [dbo].[MedicalStores]
SET [LogoUrl] = ISNULL([LogoUrl], N'/logos/city-care.svg'),
    [LicenseNumber] = ISNULL([LicenseNumber], N'DL-20B-KA-2026-0091'),
    [GstNumber] = ISNULL([GstNumber], N'29AABCC1234F1Z2'),
    [StoreType] = ISNULL([StoreType], N'Retail Pharmacy'),
    [District] = ISNULL([District], N'Bengaluru Urban'),
    [FirmName] = ISNULL([FirmName], [StoreName]),
    [LicensedPremises] = ISNULL([LicensedPremises], N'42 MG Road, Bengaluru, District-Bengaluru Urban, State-Karnataka, India -560001'),
    [DisclosureAuthority] = ISNULL([DisclosureAuthority], N'Karnataka Drugs Control Department'),
    [PharmacistName] = ISNULL([PharmacistName], N'Anita Sharma'),
    [PharmacistQualification] = ISNULL([PharmacistQualification], N'B.Pharm'),
    [PharmacistRegNo] = ISNULL([PharmacistRegNo], N'KSPC/2021/048219'),
    [PharmacistCouncil] = ISNULL([PharmacistCouncil], N'Karnataka State Pharmacy Council'),
    [PharmacistDutyHours] = ISNULL([PharmacistDutyHours], N'8:00 AM – 10:00 PM'),
    [PharmacistPhotoUrl] = ISNULL([PharmacistPhotoUrl], N'/pharmacists/demo-pharmacist.jpg'),
    [LastStockPublishedAt] = ISNULL([LastStockPublishedAt], CAST('2026-12-08T08:15:00.000' AS DATETIME2(3))),
    [StockWeekOf] = ISNULL([StockWeekOf], CAST('2026-12-07' AS DATE))
WHERE [Slug] = N'city-care-pharmacy';

UPDATE [dbo].[MedicalStores]
SET [LogoUrl] = ISNULL([LogoUrl], N'/logos/green-leaf.svg'),
    [LicenseNumber] = ISNULL([LicenseNumber], N'DL-20B-KA-2026-0142'),
    [GstNumber] = ISNULL([GstNumber], N'29AADCG5678M1Z9'),
    [StoreType] = ISNULL([StoreType], N'Retail & Wellness Pharmacy'),
    [District] = ISNULL([District], N'Bengaluru Urban'),
    [FirmName] = ISNULL([FirmName], [StoreName]),
    [LicensedPremises] = ISNULL([LicensedPremises], N'18 100 Feet Road, Indiranagar, Bengaluru, State-Karnataka, India -560038'),
    [DisclosureAuthority] = ISNULL([DisclosureAuthority], N'Karnataka Drugs Control Department'),
    [PharmacistName] = ISNULL([PharmacistName], N'Vikram Nair'),
    [PharmacistQualification] = ISNULL([PharmacistQualification], N'M.Pharm'),
    [PharmacistRegNo] = ISNULL([PharmacistRegNo], N'KSPC/2019/032910'),
    [PharmacistCouncil] = ISNULL([PharmacistCouncil], N'Karnataka State Pharmacy Council'),
    [PharmacistDutyHours] = ISNULL([PharmacistDutyHours], N'9:00 AM – 11:00 PM'),
    [LastStockPublishedAt] = ISNULL([LastStockPublishedAt], CAST('2026-12-08T09:00:00.000' AS DATETIME2(3))),
    [StockWeekOf] = ISNULL([StockWeekOf], CAST('2026-12-07' AS DATE))
WHERE [Slug] = N'green-leaf-medicals';

DECLARE @CityCareId UNIQUEIDENTIFIER = (SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = N'city-care-pharmacy');
DECLARE @GreenLeafId UNIQUEIDENTIFIER = (SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = N'green-leaf-medicals');

IF @CityCareId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [dbo].[StoreLicences] WHERE [StoreId] = @CityCareId AND [LicenceNumber] = N'DL-20B-KA-2026-0091')
    INSERT INTO [dbo].[StoreLicences] ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
    VALUES (@CityCareId, N'DL-20B-KA-2026-0091', N'20B', N'Dr. Rajesh Verma', '2026-03-01', '2031-02-28', N'Active');

IF @CityCareId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [dbo].[StoreLicences] WHERE [StoreId] = @CityCareId AND [LicenceNumber] = N'DL-21B-KA-2026-0092')
    INSERT INTO [dbo].[StoreLicences] ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
    VALUES (@CityCareId, N'DL-21B-KA-2026-0092', N'21B', N'Dr. Rajesh Verma', '2026-03-01', '2031-02-28', N'Active');

IF @GreenLeafId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM [dbo].[StoreLicences] WHERE [StoreId] = @GreenLeafId AND [LicenceNumber] = N'DL-20B-KA-2026-0142')
    INSERT INTO [dbo].[StoreLicences] ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
    VALUES (@GreenLeafId, N'DL-20B-KA-2026-0142', N'20B', N'Vikram Nair', '2026-04-10', '2031-04-09', N'Active');

-- 5. Global categories & pharma companies matching screenshots
DECLARE @Cats TABLE ([CategoryName] NVARCHAR(100), [Slug] NVARCHAR(100), [Description] NVARCHAR(300));
INSERT INTO @Cats VALUES
    (N'Pain & Fever',      N'pain-fever',     N'Analgesics and antipyretics'),
    (N'Antibiotics',       N'antibiotics',    N'Prescription antibacterial medicines'),
    (N'Digestive Care',    N'digestive',      N'Antacids, PPIs, and GI care'),
    (N'Allergy',           N'allergy',        N'Antihistamines and anti-allergic drugs'),
    (N'Diabetes',          N'diabetes',       N'Antidiabetic medications'),
    (N'Respiratory',       N'respiratory',    N'Bronchodilators and cough/respiratory care'),
    (N'Cardiac & BP',      N'cardiac-bp',     N'Blood pressure and cardiovascular medicines'),
    (N'Injections',        N'injections',     N'Hospital & clinical injectable formulations');

INSERT INTO [dbo].[MedicineCategories] ([CategoryName], [Slug], [Description], [CreatedByUserId], [UpdatedByUserId])
SELECT c.[CategoryName], c.[Slug], c.[Description], @SuperAdminId, @SuperAdminId
FROM @Cats c
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[MedicineCategories] mc
    WHERE mc.[StoreId] IS NULL AND (mc.[Slug] = c.[Slug] OR mc.[CategoryName] = c.[CategoryName])
);

DECLARE @Comps TABLE ([CompanyName] NVARCHAR(150), [Slug] NVARCHAR(150), [ShortCode] NVARCHAR(30), [Country] NVARCHAR(80));
INSERT INTO @Comps VALUES
    (N'CURE DAY',        N'cure-day',        N'CDAY', N'India'),
    (N'MANKIND',         N'mankind',         N'MKND', N'India'),
    (N'CADILA',          N'cadila',          N'CADL', N'India'),
    (N'STADMED',         N'stadmed',         N'STDM', N'India'),
    (N'SANSOFI',         N'sansofi',         N'SNSF', N'India'),
    (N'NEILSEN',         N'neilsen',         N'NLSN', N'India'),
    (N'TORRENT PHARMA',  N'torrent-pharma',  N'TRNT', N'India'),
    (N'Micro Labs',      N'micro-labs',      N'MLAB', N'India'),
    (N'Alembic Pharmaceuticals', N'alembic', N'ALMB', N'India'),
    (N'Alkem Laboratories', N'alkem',        N'ALKM', N'India'),
    (N'GSK',             N'gsk',             N'GSK',  N'United Kingdom'),
    (N'USV',             N'usv',             N'USV',  N'India');

INSERT INTO [dbo].[MedicineCompanies] ([CompanyName], [Slug], [ShortCode], [Country], [CreatedByUserId], [UpdatedByUserId])
SELECT c.[CompanyName], c.[Slug], c.[ShortCode], c.[Country], @SuperAdminId, @SuperAdminId
FROM @Comps c
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[MedicineCompanies] mco
    WHERE mco.[StoreId] IS NULL AND (mco.[Slug] = c.[Slug] OR mco.[CompanyName] = c.[CompanyName])
);

-- Lookup IDs
DECLARE @CatPain UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'pain-fever');
DECLARE @CatAbx  UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'antibiotics');
DECLARE @CatGI   UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'digestive');
DECLARE @CatAll  UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'allergy');
DECLARE @CatDia  UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'diabetes');
DECLARE @CatResp UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'respiratory');
DECLARE @CatBP   UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'cardiac-bp');
DECLARE @CatInj  UNIQUEIDENTIFIER = (SELECT TOP 1 [CategoryId] FROM [dbo].[MedicineCategories] WHERE [StoreId] IS NULL AND [Slug] = N'injections');

DECLARE @CompCureDay UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'cure-day');
DECLARE @CompMankind UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'mankind');
DECLARE @CompCadila  UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'cadila');
DECLARE @CompStadmed UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'stadmed');
DECLARE @CompSansofi UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'sansofi');
DECLARE @CompNeilsen UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'neilsen');
DECLARE @CompTorrent UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'torrent-pharma');
DECLARE @CompAlkem   UNIQUEIDENTIFIER = (SELECT TOP 1 [CompanyId] FROM [dbo].[MedicineCompanies] WHERE [StoreId] IS NULL AND [Slug] = N'alkem');

-- 6. Seed medicines matching the screenshots (Parul Medical Store)
DECLARE @NewMeds TABLE (
    [BrandName] NVARCHAR(180),
    [GenericName] NVARCHAR(220),
    [CategoryId] UNIQUEIDENTIFIER,
    [CompanyId] UNIQUEIDENTIFIER,
    [DosageForm] NVARCHAR(60),
    [Strength] NVARCHAR(60),
    [PackSize] NVARCHAR(60),
    [NormalizedKey] NVARCHAR(320),
    [Rx] BIT,
    [Batch] NVARCHAR(60),
    [Qty] INT,
    [MRP] DECIMAL(12,2),
    [PTR] DECIMAL(12,2),
    [PTC] DECIMAL(12,2)
);

INSERT INTO @NewMeds VALUES
    (N'AASHIRAB INJ',       N'RABEPRAZOLE SODIUM',                  @CatInj,  @CompCureDay, N'Injection', N'20 mg',    N'1 Vial',       N'aashirab inj|20 mg|injection|1 vial',            1, N'PRL-2601', 42,  263.00,  65.00, 125.00),
    (N'ABIWAYS CAP',        N'ACEBROPHYLLINE & ACETYLCYSTEINE',     @CatResp, @CompMankind, N'Capsule',   N'100/600mg',N'Strip of 10',  N'abiways cap|100/600mg|capsule|strip of 10',      1, N'PRL-2602', 35,  246.00, 177.10, 220.00),
    (N'ACILOC INJ',         N'RANITIDINE',                          @CatInj,  @CompCadila,  N'Injection', N'50 mg',    N'2 ml Amp',     N'aciloc inj|50 mg|injection|2 ml amp',            1, N'PRL-2603', 110,   7.40,   5.60,   7.40),
    (N'ALKASOL 100 ML SYP', N'DISODIUM HYDROGEN CITRATE SOLUTION',  @CatGI,   @CompStadmed, N'Syrup',     N'100 ml',   N'Bottle 100ml', N'alkasol 100 ml syp|100 ml|syrup|bottle 100ml',   0, N'PRL-2604', 28,  180.00, 130.40, 165.00),
    (N'ALLEGRA 120 MG TAB', N'FEXOFENADINE HYDROCHLORIDE',          @CatAll,  @CompSansofi, N'Tablet',    N'120 mg',   N'Strip of 10',  N'allegra 120 mg tab|120 mg|tablet|strip of 10',   0, N'PRL-2605', 56,  272.00, 208.00, 255.00),
    (N'ALLEGRA 180 MG TAB', N'FEXOFENADINE HYDROCHLORIDE',          @CatAll,  @CompSansofi, N'Tablet',    N'180 mg',   N'Strip of 10',  N'allegra 180 mg tab|180 mg|tablet|strip of 10',   1, N'PRL-2606', 44,  316.00, 227.00, 295.00),
    (N'AMIREX 100 INJ',     N'AMIKACIN SULPHATE',                   @CatInj,  @CompNeilsen, N'Injection', N'100 mg',   N'1 Vial',       N'amirex 100 inj|100 mg|injection|1 vial',         1, N'PRL-2607', 22,   45.00,  16.00,  38.00),
    (N'AMIREX-250 MG INJ',  N'AMIKACIN SULPHATE',                   @CatInj,  @CompNeilsen, N'Injection', N'250 mg',   N'1 Vial',       N'amirex-250 mg inj|250 mg|injection|1 vial',      1, N'PRL-2608', 18,   58.24,  18.00,  48.00),
    (N'AMJECT 500 MG',      N'AMIKACIN SULPHATE',                   @CatInj,  @CompAlkem,   N'Injection', N'500 mg',   N'1 Vial',       N'amject 500 mg|500 mg|injection|1 vial',          1, N'PRL-2609', 30,  115.73,  24.00,  90.00),
    (N'AMLOKIND TAB',       N'AMLODIPINE & ATENOLOL',               @CatBP,   @CompMankind, N'Tablet',    N'5/50 mg',  N'Strip of 15',  N'amlokind tab|5/50 mg|tablet|strip of 15',        1, N'PRL-2610', 80,   61.81,  51.80,  58.00),
    (N'AMPOXINE 1 G',       N'AMPICILLIN & CLOXACILLIN',            @CatAbx,  @CompTorrent, N'Injection', N'1 g',      N'1 Vial',       N'ampoxine 1 g|1 g|injection|1 vial',              1, N'PRL-2611', 9,    54.22,  44.00,  50.00),
    (N'ATORVA 10 MG TAB',   N'ATORVASTATIN',                        @CatBP,   @CompTorrent, N'Tablet',    N'10 mg',    N'Strip of 15',  N'atorva 10 mg tab|10 mg|tablet|strip of 15',      1, N'PRL-2612', 64,  125.00,  72.00, 125.00);

INSERT INTO [dbo].[Medicines] (
    [BrandName], [GenericName], [CategoryId], [CompanyId],
    [DosageForm], [Strength], [PackSize], [NormalizedKey],
    [RequiresPrescription], [CreatedByUserId], [UpdatedByUserId]
)
SELECT
    nm.[BrandName], nm.[GenericName], nm.[CategoryId], nm.[CompanyId],
    nm.[DosageForm], nm.[Strength], nm.[PackSize], nm.[NormalizedKey],
    nm.[Rx], @SuperAdminId, @SuperAdminId
FROM @NewMeds nm
WHERE NOT EXISTS (
    SELECT 1 FROM [dbo].[Medicines] m WHERE m.[NormalizedKey] = nm.[NormalizedKey]
);

-- Link all 12 new medicines to Parul Medical Store with MRP, PTR, PTC (SellingPrice)
INSERT INTO [dbo].[StoreMedicines] (
    [StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
    [Quantity], [LowStockThreshold], [MRP], [PTR], [SellingPrice],
    [IsAvailable], [IsActive], [RackLocation], [CreatedByUserId], [UpdatedByUserId]
)
SELECT
    @ParulStoreId, m.[MedicineId], nm.[Batch], nm.[Batch], DATEADD(MONTH, 18, CAST('2026-12-01' AS DATE)),
    nm.[Qty], 12, nm.[MRP], nm.[PTR], nm.[PTC],
    CASE WHEN nm.[Qty] > 0 THEN 1 ELSE 0 END, 1, N'H-01', @ParulAdminId, @ParulAdminId
FROM @NewMeds nm
INNER JOIN [dbo].[Medicines] m ON m.[NormalizedKey] = nm.[NormalizedKey]
WHERE @ParulStoreId IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM [dbo].[StoreMedicines] sm
      WHERE sm.[StoreId] = @ParulStoreId AND sm.[MedicineId] = m.[MedicineId] AND sm.[BatchNumberNorm] = UPPER(nm.[Batch])
  );

-- Also add the existing 5 global demo medicines to Parul Medical Store (total = 17, triggers pagination!)
DECLARE @ExistingPtrMap TABLE ([NormalizedKey] NVARCHAR(320), [Batch] NVARCHAR(60), [Qty] INT, [MRP] DECIMAL(12,2), [PTR] DECIMAL(12,2), [PTC] DECIMAL(12,2));
INSERT INTO @ExistingPtrMap VALUES
    (N'dolo 650|650 mg|tablet|strip of 15',               N'PRL-D650', 140,  34.50,  22.50,  32.00),
    (N'azithral 500|500 mg|tablet|strip of 5',            N'PRL-AZ50',  48, 132.00,  94.00, 120.00),
    (N'pan-d|40 mg/30 mg|capsule|strip of 15',            N'PRL-PND1',  62, 215.00, 154.00, 195.00),
    (N'augmentin 625 duo|625 mg|tablet|strip of 10',      N'PRL-AG62',  26, 223.00, 168.00, 205.00),
    (N'glycomet-gp 2|2 mg/500 mg|tablet|strip of 15',     N'PRL-GL20',   0, 165.00, 118.00, 150.00);

INSERT INTO [dbo].[StoreMedicines] (
    [StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
    [Quantity], [LowStockThreshold], [MRP], [PTR], [SellingPrice],
    [IsAvailable], [IsActive], [RackLocation], [CreatedByUserId], [UpdatedByUserId]
)
SELECT
    @ParulStoreId, m.[MedicineId], e.[Batch], e.[Batch], DATEADD(MONTH, 16, CAST('2026-12-01' AS DATE)),
    e.[Qty], 12, e.[MRP], e.[PTR], e.[PTC],
    CASE WHEN e.[Qty] > 0 THEN 1 ELSE 0 END, 1, N'M-02', @ParulAdminId, @ParulAdminId
FROM @ExistingPtrMap e
INNER JOIN [dbo].[Medicines] m ON m.[NormalizedKey] = e.[NormalizedKey]
WHERE @ParulStoreId IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM [dbo].[StoreMedicines] sm
      WHERE sm.[StoreId] = @ParulStoreId AND sm.[MedicineId] = m.[MedicineId] AND sm.[BatchNumberNorm] = UPPER(e.[Batch])
  );

-- 7. Populate PTR on existing City Care & Green Leaf store medicines where NULL
UPDATE [dbo].[StoreMedicines]
SET [PTR] = ROUND(ISNULL([SellingPrice], [MRP]) * 0.72, 2)
WHERE [PTR] IS NULL AND ([SellingPrice] IS NOT NULL OR [MRP] IS NOT NULL);

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH;
GO
