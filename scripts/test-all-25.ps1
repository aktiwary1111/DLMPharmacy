$ErrorActionPreference = 'Continue'
$Base = 'http://127.0.0.1:8081'
$ApiBase = "$Base/api/v1"
$Results = New-Object System.Collections.Generic.List[object]
$ids = @{}
$SessionCookieFile = Join-Path $PSScriptRoot 'bulk-test-cookies.txt'

if (Test-Path $SessionCookieFile) { Remove-Item $SessionCookieFile -Force -ErrorAction SilentlyContinue }

function Add-Result($api,$name,$status,$detail) {
  $Results.Add([pscustomobject]@{API=$api; Name=$name; Status=$status; Detail=$detail})
}

function Call-Api($apiNumber,$method,$path,$body=$null,$expected=@(200,201),$contentType='application/json') {
  $responseFile = [System.IO.Path]::GetTempFileName()
  $statusFile = [System.IO.Path]::GetTempFileName()
  $errorFile = [System.IO.Path]::GetTempFileName()
  $bodyFile = $null

  try {
    $url = "$ApiBase$path"
    $isLogin = ($method -eq 'POST' -and $path -eq '/auth/login')

    # Use the same curl.exe mechanism that was already verified manually.
    # IMPORTANT: do not use Start-Process; direct native invocation preserves
    # each argument exactly as supplied.
    $curlArgs = @(
      '--silent',
      '--show-error',
      '--max-time', '30',
      '--request', $method,
      '--header', "Content-Type: $contentType",
      '--output', $responseFile,
      '--write-out', '%{http_code}',
      '--cookie-jar', $SessionCookieFile
    )

    # Login must start without an existing session cookie.
    # Every subsequent request reuses the JSESSIONID saved by curl.
    if (-not $isLogin) {
      $curlArgs += @('--cookie', $SessionCookieFile)
    }

    if ($null -ne $body) {
      if ($isLogin) {
        $jsonBody = '{"username":"admin","password":"Admin@123"}'
      } else {
        $jsonBody = $body | ConvertTo-Json -Depth 20 -Compress
      }

      $bodyFile = [System.IO.Path]::GetTempFileName()
      [System.IO.File]::WriteAllText(
        $bodyFile,
        $jsonBody,
        (New-Object System.Text.UTF8Encoding -ArgumentList $false)
      )
      $curlArgs += @('--data-binary', "@$bodyFile")
    }

    $curlArgs += $url

    $statusText = (& curl.exe @curlArgs 2> $errorFile | Out-String).Trim()
    $exitCode = $LASTEXITCODE

    $raw = ''
    if (Test-Path $responseFile) {
      $raw = Get-Content $responseFile -Raw
    }

    $curlError = ''
    if (Test-Path $errorFile) {
      $curlError = Get-Content $errorFile -Raw
    }

    $code = 0
    if ($statusText -match '(\d{3})\s*$') {
      $code = [int]$Matches[1]
    }

    if ($exitCode -ne 0 -and $code -eq 0) {
      $raw = $curlError
      if ([string]::IsNullOrWhiteSpace($raw)) { $raw = $statusText }
    }

    $json = $null
    if (-not [string]::IsNullOrWhiteSpace($raw)) {
      try { $json = $raw | ConvertFrom-Json } catch {}
    }

    return @{
      Ok   = ($expected -contains $code)
      Code = $code
      Json = $json
      Raw  = $raw
    }
  }
  catch {
    return @{
      Ok   = $false
      Code = 0
      Json = $null
      Raw  = $_.Exception.Message
    }
  }
  finally {
    if (Test-Path $responseFile) { Remove-Item $responseFile -Force -ErrorAction SilentlyContinue }
    if (Test-Path $statusFile) { Remove-Item $statusFile -Force -ErrorAction SilentlyContinue }
    if (Test-Path $errorFile) { Remove-Item $errorFile -Force -ErrorAction SilentlyContinue }
    if ($bodyFile -and (Test-Path $bodyFile)) { Remove-Item $bodyFile -Force -ErrorAction SilentlyContinue }
  }
}

function Test-Call($api,$name,$method,$path,$body=$null,$expected=@(200,201)) {
  $r=Call-Api $api $method $path $body $expected
  if($r.Ok){Add-Result $api $name 'PASS' "HTTP $($r.Code)"} else {Add-Result $api $name 'FAIL' "HTTP $($r.Code): $($r.Raw)"}
  return $r
}

Write-Host "DLMClinicFlow V2 - Bulk API Test (25 APIs)" -ForegroundColor Cyan
Write-Host "Target: $Base"

# 21 Authentication first (session cookie is required by most APIs)
$r=Test-Call 21 'Login' POST '/auth/login' @{username='admin';password='Admin@123'}
if(-not $r.Ok){ Write-Host 'Login failed. Remaining authenticated tests cannot continue.' -ForegroundColor Red; $Results | Format-Table -AutoSize; exit 1 }
Test-Call 21 'Me' GET '/auth/me' | Out-Null
Test-Call 21 'Session' GET '/auth/session' | Out-Null
Test-Call 21 'Refresh' POST '/auth/refresh' | Out-Null
Test-Call 21 'Forgot password contract' POST '/auth/forgot-password' @{usernameOrEmail='admin'} | Out-Null
# Reset-password is deliberately checked against the contract; current implementation may expose 501.
Test-Call 21 'Reset password endpoint' POST '/auth/reset-password' @{token='bulk-test-invalid-token';newPassword='NeverUsed@123'} @(200,400,401,404) | Out-Null

# 1 Context
Test-Call 1 'Operational context' GET '/context' | Out-Null
Test-Call 1 'Branch access' GET '/context/branches' | Out-Null

# 2 Patient
$r=Test-Call 2 'Patient list' GET '/patients' 
if($r.Json -and $r.Json.content -and $r.Json.content.Count -gt 0){$ids.patient=[int]$r.Json.content[0].id}
if(-not $ids.patient){
  $p=@{salutation='Shri';firstName='BulkTest';lastName='Patient';gender='FEMALE';bloodGroup='O+';dateOfBirth='1995-05-15';phone='9000000001'}
  $r=Test-Call 2 'Create patient' POST '/patients' $p
  if($r.Json){$ids.patient=[int]$r.Json.id}
}
if($ids.patient){Test-Call 2 'Get patient' GET "/patients/$($ids.patient)" | Out-Null}

# 3 Doctor
$r=Test-Call 3 'Doctor list' GET '/doctors'
if($r.Json -and $r.Json.Count -gt 0){$ids.doctor=[int]$r.Json[0].id}
if(-not $ids.doctor){
  $d=@{doctorCode='BULK-DOC';firstName='Bulk';lastName='Doctor';registrationNumber='BULK-REG';phone='9000000002';email='bulk.doctor@example.com'}
  $r=Test-Call 3 'Create doctor' POST '/doctors' $d
  if($r.Json){$ids.doctor=[int]$r.Json.id}
}
if($ids.doctor){Test-Call 3 'Get doctor' GET "/doctors/$($ids.doctor)" | Out-Null}

# 4 Schedule / availability
if($ids.doctor){
  $r=Test-Call 4 'Doctor schedules' GET "/doctors/$($ids.doctor)/schedules"; 
  if($r.Json -and $r.Json.Count -eq 0){
    $s=@{branchId=1;dayOfWeek=1;startTime='09:00:00';endTime='17:00:00';slotMinutes=30}
    Test-Call 4 'Create schedule' POST "/doctors/$($ids.doctor)/schedules" $s | Out-Null
  }
  $tom=(Get-Date).AddDays(1).ToString('yyyy-MM-dd')
  Test-Call 4 'Availability' GET "/doctors/$($ids.doctor)/availability?date=$tom" | Out-Null
}

# 5 Journey
if($ids.patient){
  $r=Test-Call 5 'Journey list' GET '/journeys'
  $j=@{patientId=$ids.patient;purpose='CONSULTATION';operatingMode='OFFLINE'}
  $r=Test-Call 5 'Create journey' POST '/journeys' $j
  if($r.Json){$ids.journey=[int]$r.Json.id; if($r.Json.activities -and $r.Json.activities.Count -gt 0){$ids.activity=[int]$r.Json.activities[0].id}}
  if($ids.journey){Test-Call 5 'Get journey' GET "/journeys/$($ids.journey)" | Out-Null}
}

# 6 Payment / Bill
if($ids.journey){
  $pay=@{journeyId=$ids.journey;amount=100.00;method='CASH';currencyCode='INR';provider='BULK_TEST';providerTransactionId=('BULK-'+[guid]::NewGuid().ToString());status='SUCCESS'}
  $r=Test-Call 6 'Successful payment + official bill' POST '/payments' $pay
  if($r.Json){$ids.payment=[int]$r.Json.id}
  Test-Call 6 'Payment list item' GET "/payments/$($ids.payment)" | Out-Null
  $r=Test-Call 6 'Bills' GET '/bills'; if($r.Json -and $r.Json.Count -gt 0){$ids.bill=[int]$r.Json[0].id}
  if($ids.bill){Test-Call 6 'Bill detail' GET "/bills/$($ids.bill)" | Out-Null}
}

# 7 Supplementary billing
if($ids.journey){
  Test-Call 7 'Supplementary bill' POST '/supplementary-bills' @{journeyId=$ids.journey;amount=10.00;method='CASH';currencyCode='INR';paymentStatus='SUCCESS';reason='Bulk API test'} | Out-Null
}

# 8 Appointment
if($ids.journey -and $ids.doctor){
  $start=(Get-Date).Date.AddDays(1).AddHours(10).ToString('yyyy-MM-ddTHH:mm:ss+05:30')
  $end=(Get-Date).Date.AddDays(1).AddHours(10).AddMinutes(30).ToString('yyyy-MM-ddTHH:mm:ss+05:30')
  $r=Test-Call 8 'Create appointment' POST '/appointments' @{journeyId=$ids.journey;doctorId=$ids.doctor;activityId=$ids.activity;scheduledStart=$start;scheduledEnd=$end}
  if($r.Json){$ids.appointment=[int]$r.Json.id}
  Test-Call 8 'Appointment list' GET '/appointments' | Out-Null
}

# 9 Queue
if($ids.appointment){
  $r=Test-Call 9 'Check-in / queue entry' POST '/queue/check-in' @{appointmentId=$ids.appointment;activityId=$ids.activity;queueType='GENERAL'}
  if($r.Json){$ids.queue=[int]$r.Json.id}
  Test-Call 9 'Queue list' GET '/queue' | Out-Null
  if($ids.queue){Test-Call 9 'Queue status' PATCH "/queue/$($ids.queue)/status?status=CALLED" | Out-Null}
}

# 10 Clinical care
if($ids.journey -and $ids.activity -and $ids.patient){
  $r=Test-Call 10 'Start clinical care' POST '/clinical/start' @{journeyId=$ids.journey;activityId=$ids.activity;patientId=$ids.patient;doctorId=$ids.doctor;notes='Bulk API test'}
  if($r.Json){$ids.clinical=[int]$r.Json.id}
  Test-Call 10 'Clinical journey' GET "/clinical/journeys/$($ids.journey)" | Out-Null
  if($ids.clinical){Test-Call 10 'Complete clinical care' PATCH "/clinical/$($ids.clinical)/complete?notes=Bulk%20test" | Out-Null}
}

# 11 Services
$r=Test-Call 11 'Services list' GET '/services'
$r=Test-Call 11 'Create service' POST '/services' @{code='BULK-SVC';name='Bulk Test Service';category='GENERAL';description='Bulk test';amount=25;currencyCode='INR'}
if($r.Json){$ids.service=[int]$r.Json.id; Test-Call 11 'Update service' PUT "/services/$($ids.service)" @{code='BULK-SVC';name='Bulk Test Service Updated';category='GENERAL';description='Bulk test';amount=30;currencyCode='INR'} | Out-Null}

# 12 Users / roles / branch access
$r=Test-Call 12 'Users' GET '/users'; if($r.Json -and $r.Json.Count -gt 0){$ids.user=[int]$r.Json[0].id}
Test-Call 12 'Roles' GET '/roles' | Out-Null
if($ids.user){Test-Call 12 'User branches' GET "/users/$($ids.user)/branches" | Out-Null}

# 13 Documents
$r=Test-Call 13 'Documents list' GET '/documents'
if($r.Json -and $r.Json.Count -gt 0){$ids.document=[int]$r.Json[0].id; Test-Call 13 'Document detail' GET "/documents/$($ids.document)" | Out-Null}

# 14 Notifications
Test-Call 14 'Notifications recent' GET '/notifications/recent' | Out-Null
Test-Call 14 'Read all notifications' POST '/notifications/read-all' | Out-Null

# 15 Audit
Test-Call 15 'Audit list' GET '/audit' | Out-Null

# 16 Hospital / Branch administration
Test-Call 16 'Hospital admin' GET '/admin/hospital' | Out-Null
Test-Call 16 'Branch admin' GET '/admin/branches' | Out-Null

# 17 Branch settings
Test-Call 17 'Branch settings' GET '/settings' | Out-Null

# 18 Payment configuration
Test-Call 18 'Payment configuration' GET '/payment-configuration' | Out-Null

# 19 Reports
Test-Call 19 'Report summary' GET '/reports/summary' | Out-Null

# 20 Pharmacy
Test-Call 20 'Medicines' GET '/medicines' | Out-Null
if($ids.journey -and $ids.patient){
  $r=Test-Call 20 'Create pharmacy transaction' POST '/pharmacy' @{journeyId=$ids.journey;patientId=$ids.patient}
  Test-Call 20 'Journey pharmacy' GET "/pharmacy/journeys/$($ids.journey)" | Out-Null
}

# 22 Reference/master data
foreach($type in @('DEPARTMENT','SPECIALIZATION','JOURNEY_PURPOSE','OPERATING_MODE','COUNTRY')){
  Test-Call 22 "Reference $type" GET "/reference/$type" | Out-Null
}

# 23 Clinical catalog
Test-Call 23 'Investigation catalog' GET '/clinical-catalog/investigations' | Out-Null
Test-Call 23 'Procedure catalog' GET '/clinical-catalog/procedures' | Out-Null
$r=Test-Call 23 'Create investigation catalog entry' POST '/clinical-catalog/investigations' @{code=('BULK-INV-'+(Get-Date).ToString('HHmmss'));name='Bulk Test Investigation';category='LAB'}
$r=Test-Call 23 'Create procedure catalog entry' POST '/clinical-catalog/procedures' @{code=('BULK-PROC-'+(Get-Date).ToString('HHmmss'));name='Bulk Test Procedure';category='GENERAL'}

# 24 Prescription
if($ids.journey -and $ids.activity){
  $rx=@{activityId=$ids.activity;doctorId=$ids.doctor;outputMode='DIGITAL';notes='Bulk API test';items=@(@{medicineName='Bulk Test Medicine';dosage='1';frequency='OD';duration='3 days';route='ORAL';instructions='After food'})}
  $r=Test-Call 24 'Create prescription' POST "/journeys/$($ids.journey)/prescriptions" $rx
  if($r.Json){$ids.prescription=[int]$r.Json.id}
  Test-Call 24 'Journey prescriptions' GET "/journeys/$($ids.journey)/prescriptions" | Out-Null
  if($ids.prescription){Test-Call 24 'Prescription detail' GET "/prescriptions/$($ids.prescription)" | Out-Null; Test-Call 24 'Patient prescriptions' GET "/patients/$($ids.patient)/prescriptions" | Out-Null}
}

# 25 Document delivery - only when a document exists
if($ids.document){
  $r=Test-Call 25 'Document deliveries list' GET "/documents/$($ids.document)/deliveries"
  Test-Call 25 'Create document delivery' POST "/documents/$($ids.document)/deliveries" @{channel='EMAIL';recipientType='ALTERNATE';recipient='bulk-test@example.com';reason='Bulk API test'} | Out-Null
} else {
  Add-Result 25 'Document delivery' 'SKIP' 'No existing document; upload is intentionally not performed by this smoke test.'
}

Write-Host "`n================ BULK TEST SUMMARY ================" -ForegroundColor Cyan
$Results | Format-Table -AutoSize
$pass=($Results | Where-Object Status -eq 'PASS').Count
$fail=($Results | Where-Object Status -eq 'FAIL').Count
$skip=($Results | Where-Object Status -eq 'SKIP').Count
Write-Host "PASS=$pass  FAIL=$fail  SKIP=$skip" -ForegroundColor $(if($fail){'Red'}else{'Green'})
$Results | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 (Join-Path $PSScriptRoot 'bulk-test-results.json')
if($fail -gt 0){ exit 1 } else { exit 0 }
