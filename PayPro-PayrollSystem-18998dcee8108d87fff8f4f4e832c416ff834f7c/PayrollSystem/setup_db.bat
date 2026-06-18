@echo off
:: ─────────────────────────────────────────────────────────────
:: PayrollSystem — Database Setup Helper
:: Run this once to add PostgreSQL 16 to PATH permanently,
:: then load schema and seed data into payroll_db.
:: ─────────────────────────────────────────────────────────────

SET PGBIN=C:\Program Files\PostgreSQL\16\bin
SET PGPASSWORD=postgres
SET PGUSER=postgres
SET PGPORT=5432
SET PGDATABASE=payroll_db

echo === PayrollPro Database Setup ===
echo PostgreSQL: %PGBIN%
echo.

:: 1. Add to PATH for this session
SET PATH=%PGBIN%;%PATH%

:: 2. Add permanently to system PATH (requires admin — may skip if denied)
setx PATH "%PGBIN%;%PATH%" /M 2>nul && echo [OK] PostgreSQL added to system PATH || echo [SKIP] Could not modify system PATH (run as Admin for permanent fix)

echo.
echo Checking connection...
psql -c "SELECT version();"
IF ERRORLEVEL 1 (
  echo [ERROR] Cannot connect. Check that postgresql-x64-16 service is Running.
  pause & exit /b 1
)

echo.
echo Creating payroll_db if missing...
psql -d postgres -c "SELECT 1 FROM pg_database WHERE datname='payroll_db';" | findstr "1 row" && echo [OK] payroll_db exists || psql -d postgres -c "CREATE DATABASE payroll_db;"

echo.
echo Loading schema...
psql -d payroll_db -f sql\schema.sql

echo.
echo Loading seed data...
psql -d payroll_db -f sql\seed.sql

echo.
echo === Setup Complete ===
echo Database: payroll_db  Port: 5432  User: postgres  Password: postgres
echo.
echo Now build and run the backend:
echo   mkdir build ^&^& cd build
echo   cmake .. -DCMAKE_BUILD_TYPE=Release
echo   cmake --build . --config Release -j4
echo   cd bin ^&^& PayrollSystem.exe
pause
