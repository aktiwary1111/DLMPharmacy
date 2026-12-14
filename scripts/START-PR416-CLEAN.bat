@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0START-PR416-CLEAN.ps1"
if errorlevel 1 (
  echo.
  echo PR416 setup did not complete. Read the error above.
  pause
)
endlocal
