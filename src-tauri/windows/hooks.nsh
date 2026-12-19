!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $R8 HKCU "Software\The Vesper Authors\Vesper" ""
  ${If} $R8 == ""
    StrCpy $R8 "$LOCALAPPDATA\Vesper"
  ${EndIf}
  ReadRegStr $R7 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Vesper" "DisplayIcon"
  ${If} $R7 == '"$R8\Vesper.exe"'
  ${OrIf} $R7 == "$R8\Vesper.exe"
    !insertmacro RestartManager_StartSession $RestartManagerSession
    ${If} $RestartManagerSession != ""
      !insertmacro RestartManager_RegisterFile $RestartManagerSession "$R8\Vesper.exe"
      ${If} $0 = 0
        System::Call 'RSTRTMGR::RmGetList(p $RestartManagerSession, *i .r1, *i .r2, p 0, *i .r3) i .r0'
        ${If} $0 = ${ERROR_MORE_DATA}
          !insertmacro RestartManager_EndSession $RestartManagerSession
          MessageBox MB_OK|MB_ICONEXCLAMATION "Quit Vesper from the tray, then run the NOCT installer again." /SD IDOK
          Abort "Vesper is still running."
        ${EndIf}
      ${EndIf}
      !insertmacro RestartManager_EndSession $RestartManagerSession
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  SetShellVarContext current
  ReadRegStr $R8 HKCU "Software\The Vesper Authors\Vesper" ""
  ${If} $R8 == ""
    StrCpy $R8 "$LOCALAPPDATA\Vesper"
  ${EndIf}
  ReadRegStr $R7 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Vesper" "DisplayIcon"
  ${If} $R7 == '"$R8\Vesper.exe"'
  ${OrIf} $R7 == "$R8\Vesper.exe"
    ${If} ${FileExists} "$SMPROGRAMS\Vesper.lnk"
      CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
      Delete "$SMPROGRAMS\Vesper.lnk"
    ${EndIf}
    ${If} ${FileExists} "$DESKTOP\Vesper.lnk"
      CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
      !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"
      Delete "$DESKTOP\Vesper.lnk"
    ${EndIf}
    ReadRegStr $R6 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Vesper"
    ${If} $R6 != ""
      WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "NOCT" '"$INSTDIR\${MAINBINARYNAME}.exe" --autostart'
      DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Vesper"
    ${EndIf}
    Delete /REBOOTOK "$R8\Vesper.exe"
    ${If} $R8 != $INSTDIR
      Delete /REBOOTOK "$R8\uninstall.exe"
      RMDir /REBOOTOK "$R8"
    ${EndIf}
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Vesper"
    DeleteRegKey HKCU "Software\The Vesper Authors\Vesper"
    DeleteRegKey /ifempty HKCU "Software\The Vesper Authors"
  ${EndIf}
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayName" "NOCT"
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ${If} $UpdateMode <> 1
    IfFileExists "$INSTDIR\NOCT.exe" 0 +2
      ExecWait '"$INSTDIR\NOCT.exe" --cleanup'
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    SetShellVarContext current
    RmDir /r "$APPDATA\Vesper"
    RmDir /r "$APPDATA\gripe.xan.vesper"
  ${EndIf}
!macroend
