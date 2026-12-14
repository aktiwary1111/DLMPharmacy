param(
  [string]$DbHost = "127.0.0.1",
  [int]$DbPort = 5433,
  [string]$DbName = "dlm_pharmacy_pr416",
  [string]$DbUser = "dlmclinicflow_pr17_app",
  [string]$InvoiceFolder = "$env:USERPROFILE\.dlm-pharmacy\invoices",
  [string]$BackupRoot = "$env:USERPROFILE\DLM-Pharmacy-Backups"
)
$ErrorActionPreference = "Stop"
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $BackupRoot $stamp
New-Item -ItemType Directory -Force -Path $target | Out-Null
$dump = Join-Path $target "$DbName.dump"
Write-Host "Creating PostgreSQL backup..."
& pg_dump --host $DbHost --port $DbPort --username $DbUser --format=custom --no-owner --file $dump $DbName
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed; backup is incomplete." }
if (Test-Path $InvoiceFolder) {
  Write-Host "Copying local invoice/OCR source files..."
  Copy-Item -LiteralPath $InvoiceFolder -Destination (Join-Path $target "invoices") -Recurse
}
Get-ChildItem -LiteralPath $target -File -Recurse | Get-FileHash -Algorithm SHA256 |
  ForEach-Object { "$($_.Hash)  $($_.Path.Substring($target.Length + 1))" } |
  Set-Content -Encoding UTF8 (Join-Path $target "SHA256SUMS.txt")
Write-Host "Backup created: $target"
