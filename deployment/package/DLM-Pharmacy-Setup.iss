#define AppName "DLM Pharmacy"
#ifndef AppVersion
#define AppVersion "1.0.0"
#endif
[Setup]
AppId={{D17A62B7-6A71-4B3A-9B6E-3D9A8A9C1A71}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=DLM Pharmacy
DefaultDirName={autopf}\DLM Pharmacy
DefaultGroupName=DLM Pharmacy
OutputDir=deployment\package\artifacts
OutputBaseFilename=DLM-Pharmacy-Setup-{#AppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesInstallIn64BitMode=x64
DisableProgramGroupPage=yes
[Files]
Source: "..\..\backend\target\dlm-pharmacy-backend.jar"; DestDir: "{app}\backend"; Flags: ignoreversion
Source: "..\windows\Start-DlmPharmacy.ps1"; DestDir: "{app}\deployment\windows"; Flags: ignoreversion
Source: "..\windows\Install-DlmPharmacyEmail.ps1"; DestDir: "{app}\deployment\windows"; Flags: ignoreversion
Source: "..\windows\Install-DlmPharmacyEmail.cmd"; DestDir: "{app}\deployment\windows"; Flags: ignoreversion
[Icons]
Name: "{group}\DLM Pharmacy Setup"; Filename: "{app}\deployment\windows\Install-DlmPharmacyEmail.cmd"; WorkingDir: "{app}"
