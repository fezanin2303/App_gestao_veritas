; Instalador do Fluxo 1.0.001. Não é portátil.
; Compilar: makensis scripts/instalador-windows.nsi
; Silencioso: Fluxo-Setup-1.0.001.exe /S
; O banco fluxo-consultorio fica no perfil do usuário e não entra neste pacote.

Unicode true
!include "MUI2.nsh"

Name "Fluxo"
OutFile "..\artifacts\Fluxo-Setup-1.0.001.exe"
InstallDir "$PROGRAMFILES64\Fluxo"
InstallDirRegKey HKLM "Software\Fluxo" "InstallDir"
RequestExecutionLevel admin
BrandingText "Consultório Vanessa Klein"
ShowInstDetails show

!define MUI_ABORTWARNING
!define MUI_ICON "${NSISDIR}\Contrib\Graphics\Icons\modern-install.ico"
!define MUI_UNICON "${NSISDIR}\Contrib\Graphics\Icons\modern-uninstall.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"

VIProductVersion "1.0.0.1"
VIAddVersionKey "ProductName" "Fluxo"
VIAddVersionKey "FileVersion" "1.0.001"
VIAddVersionKey "ProductVersion" "1.0.001"
VIAddVersionKey "FileDescription" "Controle financeiro do consultório"
VIAddVersionKey "LegalCopyright" "Consultório Vanessa Klein"

Section "Fluxo"
  SetOutPath "$INSTDIR"
  File /r "..\desktop-app\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateDirectory "$SMPROGRAMS\Fluxo"
  CreateShortcut "$SMPROGRAMS\Fluxo\Fluxo.lnk" "$INSTDIR\Fluxo.exe"
  CreateShortcut "$DESKTOP\Fluxo.lnk" "$INSTDIR\Fluxo.exe"
  WriteRegStr HKLM "Software\Fluxo" "InstallDir" "$INSTDIR"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "DisplayName" "Fluxo"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "DisplayVersion" "1.0.001"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "Publisher" "Consultório Vanessa Klein"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "UninstallString" "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "NoModify" 1
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\Fluxo.lnk"
  RMDir /r "$SMPROGRAMS\Fluxo"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo"
  DeleteRegKey HKLM "Software\Fluxo"
SectionEnd
