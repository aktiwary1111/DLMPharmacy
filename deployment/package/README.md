DLM Pharmacy Windows package

Build the ZIP on a Windows build machine with JDK 21 and Maven:
powershell -ExecutionPolicy Bypass -File .\deployment\package\Build-DlmPharmacyPackage.ps1 -Version 1.0.0

Compile Setup.exe with Inno Setup 6 after Maven build:
iscc /DAppVersion=1.0.0 .\deployment\package\DLM-Pharmacy-Setup.iss

This initial installer installs the executable backend and deployment scripts. PostgreSQL 16+ and a pre-provisioned database remain prerequisites. It does not install PostgreSQL or initialize/migrate a database. Java 21 runtime is required. No user data, invoices, dumps, secrets or credentials are packaged.
