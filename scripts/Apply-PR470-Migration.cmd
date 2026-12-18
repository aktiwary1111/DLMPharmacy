@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Apply-PR470-Migration.ps1"
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" echo PR470 migration stopped. Review the error above. No database reset was performed.
pause
exit /b %RC%
