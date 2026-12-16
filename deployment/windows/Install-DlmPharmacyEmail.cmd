@echo off
setlocal
title DLM Pharmacy - Secure Gmail SMTP Setup
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-DlmPharmacyEmail.ps1"
if errorlevel 1 (
  echo.
  echo Setup did not complete. Review the message above and retry.
  pause
  exit /b 1
)
echo.
echo Secure Gmail SMTP setup completed. No password is stored in this repository.
pause
