@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0test-all-25.ps1"
set EXITCODE=%ERRORLEVEL%
echo.
if not "%EXITCODE%"=="0" echo Bulk API test completed with failures.
if "%EXITCODE%"=="0" echo Bulk API test completed successfully.
exit /b %EXITCODE%
