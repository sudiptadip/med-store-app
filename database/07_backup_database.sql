-- =============================================================================
-- MedStorePlatformDb Backup & Verification Script
-- Run daily via SQL Server Agent / Windows Task Scheduler (sqlcmd)
-- NOTE: Adjust @BackupDir to a valid writable directory with adequate disk space.
-- =============================================================================

DECLARE @BackupDir NVARCHAR(260) = N'C:\SQLBackups\MedStorePlatformDb\';
DECLARE @Stamp NVARCHAR(32) = FORMAT(SYSUTCDATETIME(), N'yyyyMMdd_HHmmss');
DECLARE @BackupFile NVARCHAR(400) = @BackupDir + N'MedStorePlatformDb_FULL_' + @Stamp + N'.bak';
DECLARE @Desc NVARCHAR(200) = N'Automated full backup of MedStorePlatformDb (' + @Stamp + N' UTC)';

BACKUP DATABASE [MedStorePlatformDb]
TO DISK = @BackupFile
WITH
    NOFORMAT,
    NOINIT,
    NAME = @Desc,
    SKIP,
    NOREWIND,
    NOUNLOAD,
    COMPRESSION,
    CHECKSUM,
    STATS = 10;

-- Verify backup integrity (fails job immediately if backup file is corrupt)
RESTORE VERIFYONLY
FROM DISK = @BackupFile
WITH CHECKSUM;
GO

-- Example Restore Command (for DR / staging verification):
-- RESTORE DATABASE [MedStorePlatformDb_RestoreTest]
-- FROM DISK = N'C:\SQLBackups\MedStorePlatformDb\MedStorePlatformDb_FULL_YYYYMMDD_HHMMSS.bak'
-- WITH MOVE N'MedStorePlatformDb' TO N'C:\SQLData\MedStorePlatformDb_RestoreTest.mdf',
--      MOVE N'MedStorePlatformDb_log' TO N'C:\SQLData\MedStorePlatformDb_RestoreTest_log.ldf',
--      RECOVERY, CHECKSUM, STATS = 10;
