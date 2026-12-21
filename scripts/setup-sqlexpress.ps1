# Run this script in PowerShell AS ADMINISTRATOR to configure
# local SQL Server 2025 Express (MSSQL17.SQLEXPRESS) for Node.js / Prisma.
#
# Usage (from an Administrator PowerShell window):
#   powershell -ExecutionPolicy Bypass -File ".\scripts\setup-sqlexpress.ps1"

param(
  [Parameter(Mandatory = $true)]
  [string]$Password
)

$ErrorActionPreference = "Stop"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
  [Security.Principal.WindowsBuiltInRole]::Administrator
)
if (-not $isAdmin) {
  Write-Error "Please run this script from an Administrator PowerShell window."
  exit 1
}

$base = "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQLServer"

Write-Host "1. Enabling Mixed Mode Authentication..." -ForegroundColor Cyan
Set-ItemProperty -Path $base -Name "LoginMode" -Value 2

Write-Host "2. Enabling TCP/IP on static port 1433..." -ForegroundColor Cyan
Set-ItemProperty -Path "$base\SuperSocketNetLib\Tcp" -Name "Enabled" -Value 1
Set-ItemProperty -Path "$base\SuperSocketNetLib\Tcp\IPAll" -Name "TcpDynamicPorts" -Value ""
Set-ItemProperty -Path "$base\SuperSocketNetLib\Tcp\IPAll" -Name "TcpPort" -Value "1433"

Write-Host "3. Restarting SQL Server (SQLEXPRESS)..." -ForegroundColor Cyan
Restart-Service "MSSQL`$SQLEXPRESS" -Force

Write-Host "4. Ensuring MedStoreDb and SQL login [medstore_app] exist..." -ForegroundColor Cyan
$sql = @"
IF DB_ID(N'MedStoreDb') IS NULL CREATE DATABASE [MedStoreDb];
IF SUSER_ID(N'medstore_app') IS NULL
  CREATE LOGIN [medstore_app] WITH PASSWORD = N'$Password', CHECK_POLICY = ON;
ELSE
  ALTER LOGIN [medstore_app] WITH PASSWORD = N'$Password';
USE [MedStoreDb];
IF USER_ID(N'medstore_app') IS NULL
  CREATE USER [medstore_app] FOR LOGIN [medstore_app];
ALTER ROLE [db_owner] ADD MEMBER [medstore_app];
"@
sqlcmd -S "localhost\SQLEXPRESS" -E -b -Q $sql

Write-Host "5. Updating DATABASE_URL in .env.local..." -ForegroundColor Cyan
$repoRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $repoRoot ".env.local"
if (-not (Test-Path $envPath)) {
  Copy-Item (Join-Path $repoRoot ".env.example") $envPath
}
$newUrl = "DATABASE_URL=`"sqlserver://localhost:1433;database=MedStoreDb;user=medstore_app;password=$Password;encrypt=true;trustServerCertificate=true`""
(Get-Content $envPath) -replace '^DATABASE_URL=.*', $newUrl | Set-Content $envPath -Encoding utf8

Write-Host "6. Testing TCP connection as [medstore_app]..." -ForegroundColor Cyan
sqlcmd -S "tcp:localhost,1433" -U medstore_app -P "$Password" -d MedStoreDb -C -b -Q "SELECT DB_NAME() AS db, COUNT(*) AS users FROM dbo.users;" -W

Write-Host "`nDone! Now restart 'npm run dev' (Ctrl+C, then npm run dev)." -ForegroundColor Green
