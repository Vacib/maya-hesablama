; Açıq proqramı adi qaydada bağla (son yazılan yadda qalsın), sonra davam et.
!macro customCheckAppRunning
  nsExec::Exec `"$SYSDIR\taskkill.exe" /IM "${APP_EXECUTABLE_FILENAME}"`
  Pop $R0
  ${if} $R0 == 0
    Sleep 3000
  ${endif}
!macroend
