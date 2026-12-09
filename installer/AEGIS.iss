#ifndef Payload
  #error Payload must identify the prepared release folder
#endif
#ifndef OutputFolder
  #error OutputFolder must identify the installer output folder
#endif
[Setup]
AppId={{FC044B63-A9C8-49ED-80CC-F803DA10DA84}
AppName=AEGIS
AppVersion=1.1.0
AppVerName=AEGIS 1.1.0
AppPublisher=SDS-09 academic project team
DefaultDirName={localappdata}\Programs\AEGIS
DefaultGroupName=AEGIS
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir={#OutputFolder}
OutputBaseFilename=AEGIS-Setup
SetupIconFile={#Payload}\aegis.ico
UninstallDisplayIcon={app}\AEGIS.exe
LicenseFile={#Payload}\TERMS.txt
InfoBeforeFile={#Payload}\INSTALLATION.txt
WizardStyle=modern
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=yes
RestartApplications=no
DisableProgramGroupPage=yes
UninstallDisplayName=AEGIS 1.1.0

[Tasks]
Name: desktopicon; Description: "Create an AEGIS desktop shortcut"; Flags: checkedonce

[Files]
Source: "{#Payload}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\AEGIS"; Filename: "{app}\AEGIS.exe"
Name: "{group}\AEGIS Usage Guide"; Filename: "{app}\AEGIS.exe"; Parameters: "/help"
Name: "{group}\AEGIS Guided Tour"; Filename: "{app}\AEGIS.exe"; Parameters: "/tour"
Name: "{group}\Stop AEGIS"; Filename: "{app}\AEGIS.exe"; Parameters: "/stop"
Name: "{group}\AEGIS Automated Checks"; Filename: "{app}\RUN-TESTS.cmd"
Name: "{group}\Uninstall AEGIS"; Filename: "{uninstallexe}"
Name: "{autodesktop}\AEGIS"; Filename: "{app}\AEGIS.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\AEGIS.exe"; Description: "Open AEGIS"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\AEGIS.exe"; Parameters: "/stop"; RunOnceId: "StopAEGIS"; Flags: runhidden waituntilterminated skipifdoesntexist

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var ResultCode: Integer;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\AEGIS.exe')) then
  begin
    Exec(ExpandConstant('{app}\AEGIS.exe'), '/stop', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Sleep(1500);
  end;
end;
