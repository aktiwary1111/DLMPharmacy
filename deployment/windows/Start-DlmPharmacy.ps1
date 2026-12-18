[CmdletBinding()]
param([ValidateSet("OFFLINE","ONLINE","BOTH")][string]$Mode = $(if ($env:DLM_START_MODE) {$env:DLM_START_MODE} else {"BOTH"}))
$ErrorActionPreference="Stop"
$repoRoot=(Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$backendDir=Join-Path $repoRoot "backend"
$logDir=Join-Path $env:LOCALAPPDATA "DLMPharmacy\logs"
$secretDir=Join-Path $env:LOCALAPPDATA "DLMPharmacy\secrets"
New-Item -ItemType Directory -Path $logDir,$secretDir -Force | Out-Null
$logPath=Join-Path $logDir "backend-startup.log"
$tunnelProcess=$null; $smtpPassword=$null; $httpsPassword=$null; $dbPassword=$null
$originalLocation=Get-Location
function Get-UserSetting([string]$Name) {
  foreach($scope in @("Process","User","Machine")) {$value=[Environment]::GetEnvironmentVariable($Name,$scope);if(-not [string]::IsNullOrWhiteSpace($value)){return $value}}
  return $null
}
function Get-OrCreateLocalHttpsCertificate {
  $keytool=Get-Command keytool.exe -ErrorAction SilentlyContinue
  if(-not $keytool){$keytool=Get-Command keytool -ErrorAction SilentlyContinue}
  if(-not $keytool){throw "Java keytool is required for local HTTPS. Install Java 21 and ensure keytool is on PATH."}
  $keystore=Join-Path $secretDir "dlm-pharmacy-local-https.p12"
  $passwordFile=Join-Path $secretDir "local-https-keystore-password.dpapi"
  $certificate=Join-Path $secretDir "dlm-pharmacy-local-https.cer"
  if(-not (Test-Path $keystore)){
    $bytes=New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $plain=[Convert]::ToBase64String($bytes).Replace("=","").Replace("+","A").Replace("/","B")
    $secure=ConvertTo-SecureString $plain -AsPlainText -Force
    [IO.File]::WriteAllText($passwordFile,(ConvertFrom-SecureString $secure),[Text.Encoding]::UTF8)
    & $keytool.Source -genkeypair -alias dlm-local -keyalg RSA -keysize 3072 -validity 825 -storetype PKCS12 -keystore $keystore -storepass $plain -keypass $plain -dname "CN=localhost, OU=DLM Pharmacy, O=Local Device" -ext "SAN=dns:localhost,ip:127.0.0.1,ip:::1" -noprompt | Out-Null
    if($LASTEXITCODE -ne 0){throw "Could not generate the local HTTPS certificate."}
  }
  if(-not (Test-Path $passwordFile)){throw "Local HTTPS keystore exists but its DPAPI password is missing. Do not overwrite the keystore."}
  $encrypted=[IO.File]::ReadAllText($passwordFile,[Text.Encoding]::UTF8).Trim()
  $securePassword=ConvertTo-SecureString $encrypted
  $plainPassword=[Net.NetworkCredential]::new("",$securePassword).Password
  & $keytool.Source -exportcert -rfc -alias dlm-local -keystore $keystore -storepass $plainPassword -file $certificate | Out-Null
  if($LASTEXITCODE -ne 0){throw "Could not export the local HTTPS certificate."}
  $cert=New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($certificate)
  if(-not (Get-ChildItem Cert:\CurrentUser\Root | Where-Object {$_.Thumbprint -eq $cert.Thumbprint})){Import-Certificate -FilePath $certificate -CertStoreLocation Cert:\CurrentUser\Root | Out-Null}
  return @{Path=$keystore;Password=$plainPassword}
}
try {
  if(-not (Test-Path $backendDir)){throw "Backend directory not found: $backendDir"}
  $packagedJar=Join-Path $backendDir "dlm-pharmacy-backend.jar"
  $usePackagedJar=Test-Path $packagedJar
  if($usePackagedJar){if(-not (Get-Command java -ErrorAction SilentlyContinue)){throw "Java 21 runtime is required."}} elseif(-not (Get-Command mvn -ErrorAction SilentlyContinue)){throw "Maven is not on PATH and no packaged backend JAR was found."}
  $dbUrl=Get-UserSetting "DB_URL";$dbUser=Get-UserSetting "DB_USERNAME";$dbPassword=Get-UserSetting "DB_PASSWORD"
  if(-not $dbUrl -or -not $dbUser -or -not $dbPassword){throw "DB_URL, DB_USERNAME and DB_PASSWORD must be explicitly configured in Windows User or Machine environment variables. Startup stopped before connecting to PostgreSQL."}
  if($dbUrl -notmatch '^jdbc:postgresql://'){throw "DB_URL must be an explicit PostgreSQL JDBC URL."}
  $env:DB_URL=$dbUrl;$env:DB_USERNAME=$dbUser;$env:DB_PASSWORD=$dbPassword
  $migrationApproval=Get-UserSetting "DLM_ALLOW_DATABASE_MIGRATIONS"
  if($migrationApproval -notin @("true","TRUE","1")){
    $env:SPRING_FLYWAY_ENABLED="false"
    $migrationFiles=@(Get-ChildItem (Join-Path $backendDir "src\main\resources\db\migration") -Filter "*.sql" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
    "[$(Get-Date -Format o)] Flyway DISABLED. Review migration files and approve separately after verified backup: $($migrationFiles -join ', ')" | Add-Content $logPath
  } else {$env:SPRING_FLYWAY_ENABLED="true";"[$(Get-Date -Format o)] Explicit DLM_ALLOW_DATABASE_MIGRATIONS approval detected for configured DB_URL." | Add-Content $logPath}
  $https=Get-OrCreateLocalHttpsCertificate;$httpsPassword=$https.Password
  $env:SERVER_SSL_ENABLED="true";$env:SERVER_SSL_KEY_STORE=$https.Path;$env:SERVER_SSL_KEY_STORE_TYPE="PKCS12";$env:SERVER_SSL_KEY_STORE_PASSWORD=$httpsPassword;$env:SERVER_PORT="8081";$env:SPRING_PROFILES_ACTIVE="prod"
  $env:DLM_BILL_EMAIL_SENDER=Get-UserSetting "DLM_BILL_EMAIL_SENDER"
  $env:DLM_BILL_EMAIL_SMTP_HOST="smtp.gmail.com";$env:DLM_BILL_EMAIL_SMTP_PORT="587";$env:DLM_BILL_EMAIL_SMTP_STARTTLS="true";$env:DLM_BILL_EMAIL_SMTP_SSL="false"
  $env:DLM_TRUSTED_PROXY_PATTERN="(?!)";$env:DLM_TRUSTED_PROXY_ADDRESSES=""
  $localOrigins="https://localhost:8081,https://127.0.0.1:8081"
  $publicOrigin=$null
  if($Mode -ne "OFFLINE"){
    try {
      $cloudflared=Get-Command cloudflared.exe -ErrorAction SilentlyContinue
      if(-not $cloudflared){$cloudflared=Get-Command cloudflared -ErrorAction SilentlyContinue}
      $candidates=@((Join-Path $PSScriptRoot "cloudflared.exe"),(Join-Path $HOME "Downloads\cloudflared.exe"),(Join-Path $HOME "Desktop\cloudflared.exe"),(Join-Path $env:ProgramFiles "cloudflared\cloudflared.exe"),(Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe")) | Where-Object {$_ -and (Test-Path $_)}
      $cloudflaredPath=if($cloudflared){$cloudflared.Source}elseif($candidates.Count){$candidates[0]}else{$null}
      if(-not $cloudflaredPath){throw "cloudflared.exe was not found."}
      # Unique per-run log files avoid collisions with a cloudflared process left by an earlier launcher run.
      $runId="{0}-{1}" -f (Get-Date -Format "yyyyMMdd-HHmmss-fff"),$PID
      $tunnelOut=Join-Path $logDir "cloudflared-$runId.stdout.log";$tunnelErr=Join-Path $logDir "cloudflared-$runId.stderr.log"
      $customHostname=Get-UserSetting "DLM_PUBLIC_HOSTNAME";$namedTunnel=Get-UserSetting "DLM_CLOUDFLARE_TUNNEL_NAME";$credentialsFile=Get-UserSetting "DLM_CLOUDFLARE_CREDENTIALS_FILE"
      Set-Content $tunnelOut "" -Encoding UTF8;Set-Content $tunnelErr "" -Encoding UTF8
      if($customHostname){
        if($customHostname -notmatch "^(?=.{1,253}$)([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$"){throw "DLM_PUBLIC_HOSTNAME must be a fully-qualified DNS hostname."}
        if(-not $namedTunnel -or -not $credentialsFile -or -not (Test-Path $credentialsFile)){throw "Custom hostname requires DLM_CLOUDFLARE_TUNNEL_NAME and DLM_CLOUDFLARE_CREDENTIALS_FILE."}
        $tunnelConfig=Join-Path $secretDir "cloudflared-config.yml"
        $configLines=@("tunnel: $namedTunnel","credentials-file: `"$credentialsFile`"","ingress:","  - hostname: $customHostname","    service: https://127.0.0.1:8081","    originRequest:","      noTLSVerify: true","  - service: http_status:404")
        Set-Content -Path $tunnelConfig -Value $configLines -Encoding UTF8
        $tunnelProcess=Start-Process -FilePath $cloudflaredPath -ArgumentList @("tunnel","--no-autoupdate","--config",$tunnelConfig,"run",$namedTunnel) -PassThru -WindowStyle Hidden -RedirectStandardOutput $tunnelOut -RedirectStandardError $tunnelErr
        Start-Sleep -Seconds 2
        if($tunnelProcess.HasExited){throw "Cloudflare named tunnel exited. Check tunnel name, credentials and DNS route."}
        $publicOrigin="https://$customHostname"
      } else {
        $tunnelProcess=Start-Process -FilePath $cloudflaredPath -ArgumentList @("tunnel","--no-autoupdate","--url","https://127.0.0.1:8081","--no-tls-verify") -PassThru -WindowStyle Hidden -RedirectStandardOutput $tunnelOut -RedirectStandardError $tunnelErr
        for($attempt=0;$attempt -lt 60;$attempt++){
          Start-Sleep -Seconds 1
          if($tunnelProcess.HasExited){throw "Cloudflare tunnel exited before issuing a URL."}
          $output=(Get-Content $tunnelOut -Raw -ErrorAction SilentlyContinue)+[Environment]::NewLine+(Get-Content $tunnelErr -Raw -ErrorAction SilentlyContinue)
          $match=[regex]::Match($output,"https://[a-z0-9-]+\.trycloudflare\.com")
          if($match.Success){$publicOrigin=$match.Value;break}
        }
        if(-not $publicOrigin){throw "Cloudflare Quick Tunnel did not issue a URL within 60 seconds."}
      }
      $env:DLM_TRUSTED_PROXY_PATTERN="127\.0\.0\.1";$env:DLM_TRUSTED_PROXY_ADDRESSES="127.0.0.1"
      "[$(Get-Date -Format o)] $Mode mode. Public HTTPS origin: $publicOrigin" | Add-Content $logPath
      Write-Host "DLM Pharmacy remote URL: $publicOrigin"
    } catch {
      if($tunnelProcess -and -not $tunnelProcess.HasExited){Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue;$tunnelProcess=$null}
      if($Mode -eq "ONLINE"){throw "ONLINE mode could not establish its required Cloudflare tunnel. $($_.Exception.Message)"}
      $diagnostic=$_.Exception.Message
      "[$(Get-Date -Format o)] WARNING: BOTH mode continuing locally; remote tunnel unavailable: $diagnostic" | Add-Content $logPath
      Write-Warning "Remote access is unavailable; local DLM Pharmacy will still start. $diagnostic"
    }
  }
  if($publicOrigin){
    $env:DLM_CORS_ALLOWED_ORIGINS="$localOrigins,$publicOrigin"
    Write-Host "DLM Pharmacy BOTH mode: local https://localhost:8081 and remote $publicOrigin"
  } else {
    $env:DLM_CORS_ALLOWED_ORIGINS=$localOrigins
    if($Mode -eq "OFFLINE"){
      "[$(Get-Date -Format o)] OFFLINE mode. Local HTTPS: https://localhost:8081 (no tunnel started)." | Add-Content $logPath
      Write-Host "DLM Pharmacy OFFLINE URL: https://localhost:8081"
    } else { Write-Host "DLM Pharmacy BOTH mode: local https://localhost:8081 (remote tunnel unavailable)" }
  }
  $smtpSecretPath=Get-UserSetting "DLM_BILL_EMAIL_SMTP_PASSWORD_FILE"
  if(-not $smtpSecretPath){$smtpSecretPath=Join-Path $secretDir "gmail-app-password.dpapi"}
  if(-not (Test-Path $smtpSecretPath)){throw "Encrypted Gmail App Password not found. Run Install-DlmPharmacyEmail.cmd first."}
  $encryptedSmtp=[IO.File]::ReadAllText($smtpSecretPath,[Text.Encoding]::UTF8).Trim()
  $smtpSecure=ConvertTo-SecureString $encryptedSmtp;$smtpPassword=[Net.NetworkCredential]::new("",$smtpSecure).Password
  $env:DLM_BILL_EMAIL_SMTP_PASSWORD=$smtpPassword
  if(-not $env:DLM_BILL_EMAIL_SENDER){throw "DLM_BILL_EMAIL_SENDER is not configured for this Windows user."}
  Set-Location $backendDir
  if($usePackagedJar){& java -jar $packagedJar --spring.profiles.active=prod 2>&1 | ForEach-Object {$line=$_.ToString();foreach($secret in @($smtpPassword,$httpsPassword,$dbPassword)){if($secret){$line=$line.Replace($secret,"[REDACTED]")}};Add-Content -Path $logPath -Value $line}} else {& mvn spring-boot:run 2>&1 | ForEach-Object {$line=$_.ToString();foreach($secret in @($smtpPassword,$httpsPassword,$dbPassword)){if($secret){$line=$line.Replace($secret,"[REDACTED]")}};Add-Content -Path $logPath -Value $line}}
  if($LASTEXITCODE -ne 0){throw "Maven/Spring Boot exited with code $LASTEXITCODE. See startup log."}
} catch {
  $message=$_.Exception.Message;foreach($secret in @($smtpPassword,$httpsPassword,$dbPassword)){if($secret){$message=$message.Replace($secret,"[REDACTED]")}}
  "[$(Get-Date -Format o)] STARTUP ERROR: $message" | Add-Content $logPath
  Write-Error $message
  exit 1
} finally {
  Set-Location $originalLocation
  foreach($name in @("DLM_BILL_EMAIL_SMTP_PASSWORD","SERVER_SSL_KEY_STORE_PASSWORD","DB_URL","DB_USERNAME","DB_PASSWORD")){Remove-Item ("Env:"+$name) -ErrorAction SilentlyContinue}
  $smtpPassword=$null;$httpsPassword=$null
  if($tunnelProcess -and -not $tunnelProcess.HasExited){Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue;$tunnelProcess.WaitForExit(5000)|Out-Null}
}
