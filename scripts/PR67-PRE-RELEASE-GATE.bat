@echo off
setlocal
cd /d "%~dp0..\backend"
echo [PR-67] Clean compilation gate...
call mvn clean compile
if errorlevel 1 (
  echo [PR-67] BUILD FAILED. Packaging is blocked.
  exit /b 1
)
echo [PR-67] Compilation PASSED.
echo [PR-67] Startup gate...
call mvn spring-boot:run
if errorlevel 1 (
  echo [PR-67] STARTUP FAILED.
  exit /b 1
)
endlocal
