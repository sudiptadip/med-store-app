-- ============================================================================
-- Migration 11: Blog Posts table with full SEO metadata & starter posts
-- Target DB: MedStorePlatformDb (SQL Server)
-- Idempotent: safe to re-run multiple times.
-- ============================================================================
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [MedStorePlatformDb];
GO

BEGIN TRY
BEGIN TRAN;

IF OBJECT_ID(N'dbo.BlogPosts', N'U') IS NULL
CREATE TABLE [dbo].[BlogPosts] (
    [PostId]             UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_BlogPosts_Id] DEFAULT NEWSEQUENTIALID(),
    [Title]              NVARCHAR(200)    NOT NULL,
    [Slug]               NVARCHAR(200)    NOT NULL,
    [Excerpt]            NVARCHAR(500)    NULL,
    [Content]            NVARCHAR(MAX)    NOT NULL,
    [CoverImageUrl]      NVARCHAR(500)    NULL,
    [CoverImageAlt]      NVARCHAR(200)    NULL,
    [Category]           NVARCHAR(100)    NULL,
    [Tags]               NVARCHAR(500)    NULL,
    [AuthorName]         NVARCHAR(120)    NOT NULL CONSTRAINT [DF_BlogPosts_AuthorName] DEFAULT (N'Upgrade Pharma Editorial'),
    [AuthorUserId]       UNIQUEIDENTIFIER NULL,
    [Status]             NVARCHAR(20)     NOT NULL CONSTRAINT [DF_BlogPosts_Status] DEFAULT (N'DRAFT'),
    [IsFeatured]         BIT              NOT NULL CONSTRAINT [DF_BlogPosts_IsFeatured] DEFAULT (0),
    [ReadingTimeMinutes] INT              NOT NULL CONSTRAINT [DF_BlogPosts_ReadingTime] DEFAULT (1),
    [ViewCount]          INT              NOT NULL CONSTRAINT [DF_BlogPosts_ViewCount] DEFAULT (0),

    -- SEO & Social Sharing fields
    [MetaTitle]          NVARCHAR(160)    NULL,
    [MetaDescription]    NVARCHAR(320)    NULL,
    [MetaKeywords]       NVARCHAR(500)    NULL,
    [CanonicalUrl]       NVARCHAR(500)    NULL,
    [OgImageUrl]         NVARCHAR(500)    NULL,
    [NoIndex]            BIT              NOT NULL CONSTRAINT [DF_BlogPosts_NoIndex] DEFAULT (0),

    [PublishedAt]        DATETIME2(3)     NULL,
    [CreatedAt]          DATETIME2(3)     NOT NULL CONSTRAINT [DF_BlogPosts_CreatedAt] DEFAULT SYSUTCDATETIME(),
    [UpdatedAt]          DATETIME2(3)     NOT NULL CONSTRAINT [DF_BlogPosts_UpdatedAt] DEFAULT SYSUTCDATETIME(),
    [DeletedAt]          DATETIME2(3)     NULL,

    CONSTRAINT [PK_BlogPosts] PRIMARY KEY CLUSTERED ([PostId]),
    CONSTRAINT [UQ_BlogPosts_Slug] UNIQUE NONCLUSTERED ([Slug]),
    CONSTRAINT [CK_BlogPosts_Status] CHECK ([Status] IN (N'DRAFT', N'PUBLISHED', N'ARCHIVED')),
    CONSTRAINT [CK_BlogPosts_ReadingTime] CHECK ([ReadingTimeMinutes] >= 1),
    CONSTRAINT [CK_BlogPosts_ViewCount] CHECK ([ViewCount] >= 0),
    CONSTRAINT [FK_BlogPosts_AuthorUser] FOREIGN KEY ([AuthorUserId])
        REFERENCES [dbo].[Users]([UserId]) ON DELETE SET NULL ON UPDATE NO ACTION
);

-- Indexes for fast public listing, SEO sitemap, and category filtering
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_BlogPosts_Status_PublishedAt'
      AND object_id = OBJECT_ID(N'dbo.BlogPosts')
)
    CREATE NONCLUSTERED INDEX [IX_BlogPosts_Status_PublishedAt]
        ON [dbo].[BlogPosts]([Status], [PublishedAt] DESC)
        INCLUDE ([Title], [Slug], [Excerpt], [CoverImageUrl], [CoverImageAlt], [Category], [Tags], [AuthorName], [IsFeatured], [ReadingTimeMinutes], [NoIndex], [UpdatedAt])
        WHERE [DeletedAt] IS NULL;

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_BlogPosts_Category'
      AND object_id = OBJECT_ID(N'dbo.BlogPosts')
)
    CREATE NONCLUSTERED INDEX [IX_BlogPosts_Category]
        ON [dbo].[BlogPosts]([Category], [PublishedAt] DESC)
        WHERE [DeletedAt] IS NULL AND [Status] = N'PUBLISHED';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_BlogPosts_Featured'
      AND object_id = OBJECT_ID(N'dbo.BlogPosts')
)
    CREATE NONCLUSTERED INDEX [IX_BlogPosts_Featured]
        ON [dbo].[BlogPosts]([IsFeatured], [PublishedAt] DESC)
        WHERE [DeletedAt] IS NULL AND [Status] = N'PUBLISHED';

-- ============================================================================
-- Seed 3 SEO-ready starter posts (idempotent)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM [dbo].[BlogPosts] WHERE [Slug] = N'form-20-21-drug-licence-display-online-india')
INSERT INTO [dbo].[BlogPosts] (
    [Title], [Slug], [Excerpt], [Content], [Category], [Tags],
    [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
    [MetaTitle], [MetaDescription], [MetaKeywords], [PublishedAt]
)
VALUES (
    N'How to Display Form 20 & Form 21 Drug Licences Online for Your Pharmacy',
    N'form-20-21-drug-licence-display-online-india',
    N'A practical compliance guide for Indian retail and hospital medical stores on publishing Form 20/21 drug licences, registered pharmacist credentials, and weekly medicine stock online.',
    N'## Why Online Drug Licence Disclosure Matters

Patients and regulators across India increasingly expect transparent pharmacy information before stepping up to the counter. Displaying your **Form 20**, **Form 21** (or wholesale **Form 20B / 21B**) licence details online builds instant trust and helps you stay prepared for Food Safety & Drug Administration (FSDA) checks.

## Essential Details Every Medical Store Should Publish

Make sure your public pharmacy page clearly shows:

- **Firm Name & Licensed Premises** — Exact legal name and complete shop address matching your drug licence.
- **Licence Number & Form Type** — Active licence numbers for Form 20, Form 21, or any additional retail/hospital licence.
- **Validity Date & Status** — Renewal date so patients and inspectors can verify your licence is current.
- **Registered Pharmacist Details** — Name, qualification (e.g., D.Pharm / B.Pharm), State Pharmacy Council registration number, and on-duty hours.

## Keep Weekly Stock Transparent

Alongside licence details, publishing your weekly updated stock list helps patients confirm medicine availability from their phone before visiting the shop.

> Tip: Use a printable counter QR code so walk-in patients can scan once to check your drug licence, pharmacist profile, and current medicine availability in English or Hindi.

## Getting Started with Upgrade Pharma

With **Upgrade Pharma** (A Unit of Krishna Industries), you can register your store in under a minute, upload your Excel stock sheet, add multiple drug licences, and share a single clean link (`/store/your-pharmacy`). Need help setting up? Our **24×7 Support** team is available at **7980373694** or **upgradedigital1989@gmail.com**.',
    N'Compliance',
    N'Form 20, Form 21, Drug Licence, FSDA, Pharmacy Compliance',
    N'Upgrade Pharma Editorial',
    N'PUBLISHED',
    1,
    4,
    N'Display Form 20 & 21 Drug Licences Online | Upgrade Pharma',
    N'Learn how Indian medical stores can cleanly publish Form 20/21 drug licences, registered pharmacist details, and weekly medicine stock online.',
    N'form 20 drug licence online, form 21 pharmacy compliance, FSDA disclosure India, registered pharmacist display, medical store website',
    SYSUTCDATETIME()
);

IF NOT EXISTS (SELECT 1 FROM [dbo].[BlogPosts] WHERE [Slug] = N'prepare-10-column-pharmacy-excel-stock-sheet')
INSERT INTO [dbo].[BlogPosts] (
    [Title], [Slug], [Excerpt], [Content], [Category], [Tags],
    [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
    [MetaTitle], [MetaDescription], [MetaKeywords], [PublishedAt]
)
VALUES (
    N'How to Prepare Your 10-Column Pharmacy Excel Stock Sheet Without Errors',
    N'prepare-10-column-pharmacy-excel-stock-sheet',
    N'Step-by-step guide to formatting MedicineName, BatchNumber, ExpiryDate, MRP, PTR, and SellingPrice so your bulk pharmacy upload succeeds on the first try.',
    N'## Bulk Upload Your Pharmacy Inventory in Minutes

Typing hundreds of medicines one by one slows down every medical store. Preparing a clean **10-column Excel sheet** lets you refresh your entire online stock catalogue in seconds.

## Required & Recommended Columns

Use the exact column headers from our downloadable template:

1. **MedicineName** — Brand name and strength (e.g., *Dolo 650*).
2. **GenericName** — Salt or composition (e.g., *Paracetamol 650 mg*).
3. **CompanyName** — Manufacturer name (e.g., *Micro Labs*).
4. **CategoryName** — Tablet, Syrup, Capsule, Injection, etc.
5. **BatchNumber** — Current batch identifier.
6. **ExpiryDate** — Use `YYYY-MM-DD` format for consistent validation.
7. **Quantity** — Whole number stock count (`0` marks out of stock).
8. **MRP** — Maximum Retail Price printed on the pack.
9. **SellingPrice** — Patient price (PTC), should not exceed MRP.
10. **Description** — Optional pack size or prescription note.

## Common Mistakes to Avoid

- Avoid merged header cells or extra blank rows above Row 1.
- Never enter currency symbols (`₹`) inside numeric columns — keep plain numbers like `34.50`.
- Double-check expiry dates so expired batches are flagged before publishing.

## Need Help With Your Spreadsheet?

Download the sample template directly inside your Store Admin dashboard. If you run into any validation errors, reach out to **Upgrade Pharma 24×7 Support** at **7980373694** or **upgradedigital1989@gmail.com**.',
    N'Guides',
    N'Excel Import, Pharmacy Inventory, Stock Management, Tutorial',
    N'Upgrade Pharma Editorial',
    N'PUBLISHED',
    0,
    4,
    N'10-Column Pharmacy Excel Stock Sheet Guide | Upgrade Pharma',
    N'Follow this step-by-step guide to format your pharmacy Excel stock spreadsheet cleanly and avoid common upload errors.',
    N'pharmacy excel upload template, medical store inventory excel, bulk medicine stock import, pharmacy software India',
    DATEADD(DAY, -3, SYSUTCDATETIME())
);

IF NOT EXISTS (SELECT 1 FROM [dbo].[BlogPosts] WHERE [Slug] = N'understanding-mrp-ptr-ptc-pharmacy-pricing')
INSERT INTO [dbo].[BlogPosts] (
    [Title], [Slug], [Excerpt], [Content], [Category], [Tags],
    [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
    [MetaTitle], [MetaDescription], [MetaKeywords], [PublishedAt]
)
VALUES (
    N'Understanding MRP, PTR & PTC: Clear Medicine Pricing for Patients',
    N'understanding-mrp-ptr-ptc-pharmacy-pricing',
    N'A clear breakdown of Maximum Retail Price (MRP), Price to Retailer (PTR), and Price to Customer (PTC) and how pharmacies control public price visibility online.',
    N'## What Do MRP, PTR, and PTC Mean?

When patients browse medicine stock online, pricing labels can sometimes look confusing. Explaining these three standard Indian pharma terms builds clarity and reduces counter calls.

### MRP (Maximum Retail Price)
The highest retail price (inclusive of taxes) printed on the medicine strip or bottle. No pharmacy may charge above MRP.

### PTR (Price to Retailer)
The wholesale purchase rate at which the medical store buys the medicine from the distributor or stockist (before applicable margins and taxes depending on billing structure).

### PTC (Price to Customer)
The actual selling price charged to the patient at your store — often equal to or discounted below MRP.

## Control What Customers See

Not every store wants to share wholesale rates publicly. In your **Upgrade Pharma** dashboard settings, you can independently control whether prices and exact stock counts appear on your public `/store/your-pharmacy` link.

- Show **MRP** and **PTC** for transparent patient pricing.
- Keep **exact quantities** hidden while still displaying clear *In Stock*, *Low Stock*, or *Out of Stock* badges.
- Switch between **English and Hindi** seamlessly so every customer understands the disclaimer.

Have questions about configuring your storefront pricing? Call **Upgrade Pharma** (A Unit of Krishna Industries) on **7980373694** — **24×7 Support**.',
    N'Pharmacy Insights',
    N'MRP, PTR, PTC, Medicine Pricing, Transparency',
    N'Upgrade Pharma Editorial',
    N'PUBLISHED',
    0,
    3,
    N'MRP vs PTR vs PTC Explained for Pharmacies | Upgrade Pharma',
    N'Understand MRP, Price to Retailer (PTR), and Price to Customer (PTC) in Indian pharmacies and how to manage public price visibility online.',
    N'MRP PTR PTC meaning, pharmacy pricing India, price to retailer, price to customer, medical store transparency',
    DATEADD(DAY, -7, SYSUTCDATETIME())
);

COMMIT TRAN;
PRINT N'Migration 11 (BlogPosts table + indexes + starter posts) completed successfully.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
    DECLARE @ErrNum INT = ERROR_NUMBER();
    RAISERROR(N'Migration 11 failed (%d): %s', 16, 1, @ErrNum, @ErrMsg);
END CATCH;
GO
