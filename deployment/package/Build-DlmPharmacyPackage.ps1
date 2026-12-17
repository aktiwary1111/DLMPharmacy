param([string]$Version = '1.0.0', [string]$OutputDirectory = (Join-Path $PSScriptRoot 'artifacts'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$backend = Join-Path $root 'backend'
if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) { throw 'Maven is required on the build machine.' }
$javaVersion = (& java -version 2>&1 | Out-String)
if ($javaVersion -notmatch 'version "21\.') { throw 'JDK 21 is required.' }
Push-Location $backend
try { & mvn -B -ntp clean verify; if ($LASTEXITCODE -ne 0) { throw 'Maven verification failed.' } } finally { Pop-Location }
$jar = Get-ChildItem (Join-Path $backend 'target') -Filter '*.jar' | Where-Object { $_.Name -notmatch 'original|sources|javadoc|tests' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $jar) { throw 'Executable Spring Boot JAR was not produced.' }
$installerJar = Join-Path $backend 'target\dlm-pharmacy-backend.jar'
Copy-Item $jar.FullName $installerJar -Force
$stage = Join-Path $env:TEMP ('DLMPharmacy-' + [guid]::NewGuid().ToString('N'))
$dist = Join-Path $stage 'DLM-Pharmacy'
try {
 New-Item -ItemType Directory -Path (Join-Path $dist 'backend'),(Join-Path $dist 'deployment\windows'),(Join-Path $dist 'docs') -Force | Out-Null
 Copy-Item $jar.FullName (Join-Path $dist 'backend\dlm-pharmacy-backend.jar')
 Copy-Item (Join-Path $root 'deployment\windows\Start-DlmPharmacy.ps1'),(Join-Path $root 'deployment\windows\Install-DlmPharmacyEmail.ps1'),(Join-Path $root 'deployment\windows\Install-DlmPharmacyEmail.cmd') (Join-Path $dist 'deployment\windows')
 Copy-Item (Join-Path $root 'deployment\windows\README.md') (Join-Path $dist 'docs\WINDOWS-DEPLOYMENT.md')
 Copy-Item (Join-Path $root 'docs\INSTALLER-CONFIGURATION-AND-ACCESS-MODE-SELECTION.md') (Join-Path $dist 'docs')
 'DLM Pharmacy Windows Main Server package. Requires Windows x64, Java 21, PostgreSQL 16+ and a pre-provisioned DLM Pharmacy database. Configure DB_URL, DB_USERNAME and DB_PASSWORD. No database is created, reset, migrated, seeded or altered. Flyway remains disabled by default. No customer data, invoices, backups, database dumps, secrets or credentials are packaged.' | Set-Content (Join-Path $dist 'README-INSTALL.txt') -Encoding UTF8
 New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
 $zip = Join-Path $OutputDirectory ("DLM-Pharmacy-$Version-Windows.zip")
 Compress-Archive -Path (Join-Path $dist '*') -DestinationPath $zip -CompressionLevel Optimal -Force
 $hash = (Get-FileHash $zip -Algorithm SHA256).Hash
 "$hash  $(Split-Path $zip -Leaf)" | Set-Content ($zip + '.sha256') -Encoding ASCII
 Write-Output "PACKAGE_ZIP=$zip"; Write-Output "SHA256=$hash"
} finally { Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue }
