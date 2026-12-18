!macro NSIS_HOOK_PREINSTALL
  SetAutoClose true
!macroend

!macro NSIS_HOOK_POSTINSTALL
  CreateShortCut "$DESKTOP\HOP-K.lnk" "$INSTDIR\hop-desktop.exe" "" "$INSTDIR\hop-desktop.exe" 0
  Exec "$INSTDIR\hop-desktop.exe"
!macroend