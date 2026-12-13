; Instalador do Fluxo. Não é portátil.
; Compilar com: makensis scripts/instalador-windows.nsi
; Silencioso: Fluxo-Setup.exe /S
; O banco fluxo-consultorio fica no perfil do usuário e não entra neste pacote.

Unicode true
Name "Fluxo"
OutFile "Fluxo-Setup.exe"
InstallDir "$PROGRAMFILES64\Fluxo"
RequestExecutionLevel admin

Section "Fluxo"
  SetOutPath "$INSTDIR"
  File /r "desktop-app\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateDirectory "$SMPROGRAMS\Fluxo"
  CreateShortcut "$SMPROGRAMS\Fluxo\Fluxo.lnk" "$INSTDIR\Fluxo.exe"
  CreateShortcut "$DESKTOP\Fluxo.lnk" "$INSTDIR\Fluxo.exe"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "DisplayName" "Fluxo"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "UninstallString" "$INSTDIR\Desinstalar.exe"
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "NoModify" 1
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\Fluxo.lnk"
  RMDir /r "$SMPROGRAMS\Fluxo"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fluxo"
SectionEnd
