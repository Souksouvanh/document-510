@echo off
setlocal
set BACKUP_DIR=d:\my_program\document-510\backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set dt=%%I
set STAMP=%dt:~0,4%-%dt:~4,2%-%dt:~6,2%_%dt:~8,2%%dt:~10,2%

set PGPASSWORD=comuser2026
pg_dump -U docapp -h localhost -p 5432 -d docregistry -F c -f "%BACKUP_DIR%\docregistry_%STAMP%.dump"

if %ERRORLEVEL% EQU 0 (
  echo Backup succeeded: %BACKUP_DIR%\docregistry_%STAMP%.dump
) else (
  echo Backup failed! Check that PostgreSQL pg_dump is in PATH.
)
endlocal

