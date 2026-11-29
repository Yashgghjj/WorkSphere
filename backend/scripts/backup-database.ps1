<#
.SYNOPSIS
    WorkSphere Production PostgreSQL Backup Script
.DESCRIPTION
    Generates a timestamped pg_dump archive of the WorkSphere production database.
#>

param(
    [string]$OutputDir = "./backups",
    [string]$DatabaseName = "worksphere"
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $OutputDir "worksphere_backup_$timestamp.sql"

if (!(Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WorkSphere PostgreSQL Backup Routine" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Database: $DatabaseName"
Write-Host "Target:   $backupFile"

# Execute pg_dump
try {
    & "D:\pgsql\pgsql\bin\pg_dump.exe" -U postgres -d $DatabaseName -F p -f $backupFile
    if ($LASTEXITCODE -eq 0) {
        Write-Host " Backup successful! Saved to $backupFile" -ForegroundColor Green
    } else {
        Write-Host " Backup failed with exit code $LASTEXITCODE" -ForegroundColor Red
    }
} catch {
    Write-Host " Error running pg_dump: $_" -ForegroundColor Red
}

