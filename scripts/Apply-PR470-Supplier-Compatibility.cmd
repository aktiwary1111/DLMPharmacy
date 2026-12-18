@echo off
setlocal
set "SCRIPT=%~dp0Apply-PR470-Supplier-Compatibility.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
if errorlevel 1 (
  echo.
  echo PR470 supplier compatibility migration failed. Review the error above.
  pause
  exit /b 1
)
echo.
echo PR470 supplier compatibility migration completed.
pause
