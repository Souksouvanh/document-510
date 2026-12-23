@echo off
setlocal
set BACKUP_DIR=d:\my_program\document-510\backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set STAMP=%%I

set PGPASSWORD=comuser2026
pg_dump -U docapp -h localhost -p 5432 -d docregistry -F c -f "%BACKUP_DIR%\docregistry_%STAMP%.dump"

if %ERRORLEVEL% EQU 0 (
  echo Backup succeeded: %BACKUP_DIR%\docregistry_%STAMP%.dump
  powershell -NoProfile -Command "Get-ChildItem -Path '%BACKUP_DIR%' -Filter '*.dump' | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force"
) else (
  echo Backup failed! Check that PostgreSQL pg_dump is in PATH.
)
endlocal

