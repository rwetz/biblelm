; ╔══════════════════════════════════════╗
; ║  Ryan Wetzstein                      ║
; ║  Biblelm                             ║
; ║  2026                                ║
; ╚══════════════════════════════════════╝

; NSIS installer hooks (tauri.windows.conf.json, bundle.windows.nsis).
; An update installs over the old folder and never removes resources a
; release no longer ships. Before 2.4 the Lab's GPT shipped a python/
; package beside the app; clear it so an upgraded install matches a fresh one.

!macro NSIS_HOOK_POSTINSTALL
  RMDir /r "$INSTDIR\python"
!macroend
