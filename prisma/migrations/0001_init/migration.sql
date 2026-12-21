BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[stores] (
    [id] NVARCHAR(64) NOT NULL,
    [name] NVARCHAR(120) NOT NULL,
    [slug] NVARCHAR(64) NOT NULL,
    [licenseNumber] NVARCHAR(80),
    [phone] NVARCHAR(30),
    [email] NVARCHAR(120),
    [address] NVARCHAR(250),
    [city] NVARCHAR(80),
    [state] NVARCHAR(80),
    [postalCode] NVARCHAR(20),
    [openingHours] NVARCHAR(120),
    [isActive] BIT NOT NULL CONSTRAINT [stores_isActive_df] DEFAULT 1,
    [isPublicVisible] BIT NOT NULL CONSTRAINT [stores_isPublicVisible_df] DEFAULT 1,
    [showPricesPublicly] BIT NOT NULL CONSTRAINT [stores_showPricesPublicly_df] DEFAULT 1,
    [showExactQtyPublicly] BIT NOT NULL CONSTRAINT [stores_showExactQtyPublicly_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [stores_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [stores_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [stores_slug_key] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[users] (
    [id] NVARCHAR(64) NOT NULL,
    [name] NVARCHAR(120) NOT NULL,
    [email] NVARCHAR(160) NOT NULL,
    [emailVerified] BIT NOT NULL CONSTRAINT [users_emailVerified_df] DEFAULT 0,
    [image] NVARCHAR(500),
    [role] NVARCHAR(32) NOT NULL CONSTRAINT [users_role_df] DEFAULT 'STORE_ADMIN',
    [storeId] NVARCHAR(64),
    [isActive] BIT NOT NULL CONSTRAINT [users_isActive_df] DEFAULT 1,
    [mustChangePassword] BIT NOT NULL CONSTRAINT [users_mustChangePassword_df] DEFAULT 0,
    [lastLoginAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [users_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[sessions] (
    [id] NVARCHAR(64) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [token] NVARCHAR(255) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [sessions_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [ipAddress] NVARCHAR(64),
    [userAgent] NVARCHAR(500),
    [userId] NVARCHAR(64) NOT NULL,
    CONSTRAINT [sessions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [sessions_token_key] UNIQUE NONCLUSTERED ([token])
);

-- CreateTable
CREATE TABLE [dbo].[accounts] (
    [id] NVARCHAR(64) NOT NULL,
    [accountId] NVARCHAR(255) NOT NULL,
    [providerId] NVARCHAR(64) NOT NULL,
    [userId] NVARCHAR(64) NOT NULL,
    [accessToken] NVARCHAR(max),
    [refreshToken] NVARCHAR(max),
    [idToken] NVARCHAR(max),
    [accessTokenExpiresAt] DATETIME2,
    [refreshTokenExpiresAt] DATETIME2,
    [scope] NVARCHAR(500),
    [password] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [accounts_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [accounts_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[verifications] (
    [id] NVARCHAR(64) NOT NULL,
    [identifier] NVARCHAR(255) NOT NULL,
    [value] NVARCHAR(max) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [verifications_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [verifications_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[store_medicines] (
    [id] NVARCHAR(64) NOT NULL,
    [storeId] NVARCHAR(64) NOT NULL,
    [medicineCode] NVARCHAR(60),
    [normalizedKey] NVARCHAR(280) NOT NULL,
    [brandName] NVARCHAR(180) NOT NULL,
    [genericName] NVARCHAR(220) NOT NULL,
    [manufacturer] NVARCHAR(120),
    [dosageForm] NVARCHAR(60),
    [strength] NVARCHAR(60),
    [packSize] NVARCHAR(60),
    [category] NVARCHAR(80),
    [mrp] DECIMAL(10,2),
    [sellingPrice] DECIMAL(10,2),
    [stockQty] INT NOT NULL CONSTRAINT [store_medicines_stockQty_df] DEFAULT 0,
    [lowStockThreshold] INT NOT NULL CONSTRAINT [store_medicines_lowStockThreshold_df] DEFAULT 10,
    [isAvailable] BIT NOT NULL CONSTRAINT [store_medicines_isAvailable_df] DEFAULT 1,
    [isActive] BIT NOT NULL CONSTRAINT [store_medicines_isActive_df] DEFAULT 1,
    [requiresPrescription] BIT NOT NULL CONSTRAINT [store_medicines_requiresPrescription_df] DEFAULT 0,
    [batchNumber] NVARCHAR(60),
    [expiryDate] DATETIME2,
    [rackLocation] NVARCHAR(60),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [store_medicines_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [store_medicines_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [store_medicines_storeId_normalizedKey_key] UNIQUE NONCLUSTERED ([storeId],[normalizedKey])
);

-- CreateTable
CREATE TABLE [dbo].[import_batches] (
    [id] NVARCHAR(64) NOT NULL,
    [storeId] NVARCHAR(64) NOT NULL,
    [uploadedById] NVARCHAR(64) NOT NULL,
    [fileName] NVARCHAR(200) NOT NULL,
    [fileSizeBytes] INT NOT NULL,
    [importMode] NVARCHAR(32) NOT NULL CONSTRAINT [import_batches_importMode_df] DEFAULT 'UPSERT',
    [status] NVARCHAR(32) NOT NULL CONSTRAINT [import_batches_status_df] DEFAULT 'PREVIEW',
    [totalRows] INT NOT NULL CONSTRAINT [import_batches_totalRows_df] DEFAULT 0,
    [insertedCount] INT NOT NULL CONSTRAINT [import_batches_insertedCount_df] DEFAULT 0,
    [updatedCount] INT NOT NULL CONSTRAINT [import_batches_updatedCount_df] DEFAULT 0,
    [skippedCount] INT NOT NULL CONSTRAINT [import_batches_skippedCount_df] DEFAULT 0,
    [errorCount] INT NOT NULL CONSTRAINT [import_batches_errorCount_df] DEFAULT 0,
    [summaryJson] NVARCHAR(max),
    [startedAt] DATETIME2,
    [completedAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [import_batches_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [import_batches_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[import_row_errors] (
    [id] NVARCHAR(64) NOT NULL,
    [importBatchId] NVARCHAR(64) NOT NULL,
    [storeId] NVARCHAR(64) NOT NULL,
    [rowNumber] INT NOT NULL,
    [errorCode] NVARCHAR(60) NOT NULL,
    [errorMessage] NVARCHAR(500) NOT NULL,
    [rawRowJson] NVARCHAR(max) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [import_row_errors_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [import_row_errors_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[audit_logs] (
    [id] NVARCHAR(64) NOT NULL,
    [actorUserId] NVARCHAR(64),
    [actorRole] NVARCHAR(32) NOT NULL,
    [storeId] NVARCHAR(64),
    [action] NVARCHAR(80) NOT NULL,
    [entityType] NVARCHAR(80) NOT NULL,
    [entityId] NVARCHAR(64),
    [metadataJson] NVARCHAR(max),
    [ipAddress] NVARCHAR(64),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [audit_logs_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [audit_logs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [stores_isActive_isPublicVisible_idx] ON [dbo].[stores]([isActive], [isPublicVisible]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [users_storeId_role_idx] ON [dbo].[users]([storeId], [role]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [sessions_userId_idx] ON [dbo].[sessions]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [accounts_userId_idx] ON [dbo].[accounts]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [verifications_identifier_idx] ON [dbo].[verifications]([identifier]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [store_medicines_storeId_isActive_isAvailable_brandName_idx] ON [dbo].[store_medicines]([storeId], [isActive], [isAvailable], [brandName]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [store_medicines_storeId_isActive_genericName_idx] ON [dbo].[store_medicines]([storeId], [isActive], [genericName]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [store_medicines_storeId_category_idx] ON [dbo].[store_medicines]([storeId], [category]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [import_batches_storeId_createdAt_idx] ON [dbo].[import_batches]([storeId], [createdAt] DESC);

-- CreateIndex
CREATE NONCLUSTERED INDEX [import_row_errors_importBatchId_rowNumber_idx] ON [dbo].[import_row_errors]([importBatchId], [rowNumber]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [import_row_errors_storeId_idx] ON [dbo].[import_row_errors]([storeId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [audit_logs_storeId_createdAt_idx] ON [dbo].[audit_logs]([storeId], [createdAt] DESC);

-- CreateIndex
CREATE NONCLUSTERED INDEX [audit_logs_actorUserId_createdAt_idx] ON [dbo].[audit_logs]([actorUserId], [createdAt] DESC);

-- CreateIndex
CREATE NONCLUSTERED INDEX [audit_logs_createdAt_idx] ON [dbo].[audit_logs]([createdAt] DESC);

-- AddForeignKey
ALTER TABLE [dbo].[users] ADD CONSTRAINT [users_storeId_fkey] FOREIGN KEY ([storeId]) REFERENCES [dbo].[stores]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[sessions] ADD CONSTRAINT [sessions_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[users]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[accounts] ADD CONSTRAINT [accounts_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[users]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[store_medicines] ADD CONSTRAINT [store_medicines_storeId_fkey] FOREIGN KEY ([storeId]) REFERENCES [dbo].[stores]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[import_batches] ADD CONSTRAINT [import_batches_storeId_fkey] FOREIGN KEY ([storeId]) REFERENCES [dbo].[stores]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[import_batches] ADD CONSTRAINT [import_batches_uploadedById_fkey] FOREIGN KEY ([uploadedById]) REFERENCES [dbo].[users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[import_row_errors] ADD CONSTRAINT [import_row_errors_importBatchId_fkey] FOREIGN KEY ([importBatchId]) REFERENCES [dbo].[import_batches]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[import_row_errors] ADD CONSTRAINT [import_row_errors_storeId_fkey] FOREIGN KEY ([storeId]) REFERENCES [dbo].[stores]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[audit_logs] ADD CONSTRAINT [audit_logs_actorUserId_fkey] FOREIGN KEY ([actorUserId]) REFERENCES [dbo].[users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[audit_logs] ADD CONSTRAINT [audit_logs_storeId_fkey] FOREIGN KEY ([storeId]) REFERENCES [dbo].[stores]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH

