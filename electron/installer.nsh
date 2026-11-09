; Added to the installer by electron-builder (package.json, "nsis", "include"). electron-builder's own uninstaller
; removes the drawing type DraftingTool.Drawing (fileAssociations) but leaves .dtool pointing to it; this removes that
; pointer too, only if it is still ours, so an uninstalled app leaves no link behind (docs/features/windows-desktop.md).
!macro customUnInstall
  ReadRegStr $0 HKCU "Software\Classes\.dtool" ""
  StrCmp $0 "DraftingTool.Drawing" 0 +2
    DeleteRegValue HKCU "Software\Classes\.dtool" ""
  DeleteRegKey /ifempty HKCU "Software\Classes\.dtool\OpenWithProgids"
  DeleteRegKey /ifempty HKCU "Software\Classes\.dtool"
!macroend
