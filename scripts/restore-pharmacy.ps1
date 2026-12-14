param(
  [Parameter(Mandatory=$true)][string]$BackupFolder,
  [string]$DbHost = "127.0.0.1",
  [int]$DbPort = 5433,
  [string]$DbName = "dlm_pharmacy_pr416",
  [string]$DbUser = "dlmclinicflow_pr17_app",
  [string]$InvoiceFolder = "$env:USERPROFILE\.dlm-pharmacy\invoices"
)
$ErrorActionPreference = "Stop"
$dump = Join-Path $BackupFolder "$DbName.dump"
if (!(Test-Path $dump)) { throw "Backup dump not found: $dump" }
$confirm = Read-Host "This overwrites database '$DbName'. Type RESTORE to continue"
if ($confirm -cne "RESTORE") { throw "Restore cancelled." }
& pg_restore --host $DbHost --port $DbPort --username $DbUser --clean --if-exists --no-owner --dbname $DbName $dump
if ($LASTEXITCODE -ne 0) { throw "pg_restore failed." }
$backupInvoices = Join-Path $BackupFolder "invoices"
if (Test-Path $backupInvoices) {
  if (Test-Path $InvoiceFolder) { Copy-Item "$InvoiceFolder" "$InvoiceFolder.pre-restore-$(Get-Date -Format yyyyMMddHHmmss)" -Recurse }
  New-Item -ItemType Directory -Force -Path $InvoiceFolder | Out-Null
  Copy-Item -Path (Join-Path $backupInvoices "*") -Destination $InvoiceFolder -Recurse -Force
}
Write-Host "Database and invoice files restored. Verify application login and invoice attachments before returning to service."
