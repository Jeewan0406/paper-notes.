@echo off
rem Paper Notes launcher: opens the app in its own Microsoft Edge window.
rem Nothing is installed. App data stays in the "PaperNotes-data" folder next to this file.
setlocal DisableDelayedExpansion
set "APPDIR=%~dp0"
set "PAGE=%APPDIR%PaperNotes.html"
set "DATA=%APPDIR%PaperNotes-data"
if not exist "%PAGE%" (
  echo PaperNotes.html was not found next to this file. Extract the whole zip first.
  pause
  exit /b 1
)
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
set "URL=%PAGE:\=/%"
setlocal EnableDelayedExpansion
set "URL=!URL: =%%20!"
set "URL=!URL:#=%%23!"
set "URL=file:///!URL!"
if exist "!EDGE!" (
  start "" "!EDGE!" --app="!URL!" --user-data-dir="!DATA!" --no-first-run --no-default-browser-check --disable-extensions --disable-sync
) else (
  echo Microsoft Edge was not found. Opening Paper Notes in your default browser instead.
  start "" "!PAGE!"
)
endlocal
