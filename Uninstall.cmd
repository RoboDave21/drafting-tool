@echo off
rem Uninstall.cmd - removes everything Setup.cmd added: the .dtool registration of this Windows
rem user, the "Drafting tool" entry in Greenshot's menu, the built helper program and the hand-over
rem files. The tool itself keeps working by double-clicking index.html.
setlocal
cd /d "%~dp0"
title Drafting Tool uninstall
set "EXE=%~dp0windows\DraftingTool.exe"
set "PS1=%~dp0windows\open-file.ps1"
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "LOG=%TEMP%\drafting-tool-setup.txt"

echo.
echo   Drafting Tool uninstall
echo   -----------------------
echo   Removes what Setup.cmd added. Your drawings are not touched.
echo.
taskkill /im DraftingTool.exe /f >nul 2>&1
set "WAY=ps"
if exist "%EXE%" (
  "%EXE%" /unregister >"%LOG%" 2>&1
  if not errorlevel 1 set "WAY=exe"
)
if not "%WAY%"=="ps" goto unregistered
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%PS1%" -Mode unregister >"%LOG%" 2>&1
if not errorlevel 1 goto unregistered
type "%LOG%"
echo   .dtool drawings: could not be removed, see the message above.
goto greenshot
:unregistered
echo   .dtool drawings: removed. Double-click on them no longer opens the tool.

:greenshot
if not exist "%APPDATA%\Greenshot\Greenshot.ini" goto files
call :gs greenshot-remove
if "%RC%"=="0" goto gsdone
if not "%RC%"=="2" goto gsmanual
echo.
echo   Greenshot is running. To remove "Drafting tool" from its menu, this closes
echo   Greenshot for a moment and starts it again.
choice /c YN /m "  Do that now"
if errorlevel 2 goto gsmanual
call :gs greenshot-remove close
if "%RC%"=="0" goto gsdone

:gsmanual
echo   Greenshot was not changed. To remove the entry yourself: right-click the Greenshot icon,
echo   "Preferences", tab "Plugins", "External command", "Configure", select "Drafting tool", "Delete".
goto files

:gsdone
echo   Greenshot: "Drafting tool" removed from its menu.

:files
del /f "%EXE%" >nul 2>&1
if exist "%~dp0inbox" rmdir /s /q "%~dp0inbox"
echo   Helper program and hand-over files: deleted.
echo.
echo   Done. Setup.cmd sets it up again.
del /f "%LOG%" >nul 2>&1
echo.
pause
goto :eof

:gs
set "PSC="
if /i "%~2"=="close" set "PSC=-Close"
if "%WAY%"=="exe" (
  "%EXE%" /%~1 %~2 >"%LOG%" 2>&1
) else (
  "%PS%" -NoProfile -ExecutionPolicy Bypass -File "%PS1%" -Mode %~1 %PSC% >"%LOG%" 2>&1
)
set "RC=%errorlevel%"
exit /b
