@echo off
rem Setup.cmd - one-time setup so that Windows can hand files to the Drafting Tool: double-click on a
rem .dtool drawing, and "Drafting tool" in Greenshot's menu (README, "Open files from Windows").
rem Changes only settings of the current Windows user and needs no administrator rights.
rem Uninstall.cmd undoes it. Run it again after moving the tool folder.
rem   Setup.cmd /powershell   use the PowerShell way without trying the helper program (for testing)
setlocal
cd /d "%~dp0"
title Drafting Tool setup
set "WIN=%~dp0windows"
set "EXE=%~dp0windows\DraftingTool.exe"
set "PS1=%~dp0windows\open-file.ps1"
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "LOG=%TEMP%\drafting-tool-setup.txt"
set "DT_ROOT=%~dp0."
set "WAY="

echo.
echo   Drafting Tool setup
echo   -------------------
echo   Afterwards a double-click on a .dtool drawing opens it in the Drafting Tool,
echo   and Greenshot can send a screenshot straight to the tool.
echo   Only your own Windows user is changed. No administrator rights are needed.
echo.
if not exist "%~dp0index.html" (
  echo   Setup.cmd must stay in the Drafting Tool folder, next to index.html.
  goto end
)
if /i "%~1"=="/powershell" goto tryps

rem ---- way 1: a small program, built here with the C# compiler that comes with Windows ----
echo   Step 1 of 3: building the helper program ...
taskkill /im DraftingTool.exe /f >nul 2>&1
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo   The C# compiler of Windows was not found.
  goto tryps
)
if exist "%EXE%" del /f "%EXE%" >nul 2>&1
"%CSC%" /nologo /target:winexe /optimize+ "/win32icon:%WIN%\drafting-tool.ico" "/out:%EXE%" "%WIN%\DraftingTool.cs" >"%LOG%" 2>&1
if not exist "%EXE%" (
  echo   Building the program did not work:
  type "%LOG%"
  goto tryps
)
echo   Step 2 of 3: registering .dtool drawings ...
"%EXE%" /register >"%LOG%" 2>&1
if errorlevel 1 (
  echo   Windows did not let the helper program run, probably because of a company rule:
  type "%LOG%"
  del /f "%EXE%" >nul 2>&1
  goto tryps
)
set "WAY=exe"
goto greenshot

rem ---- way 2: the same as a PowerShell script ----
:tryps
echo.
echo   Step 2 of 3: registering .dtool drawings, the PowerShell way ...
taskkill /im DraftingTool.exe /f >nul 2>&1
if exist "%EXE%" del /f "%EXE%" >nul 2>&1
"%PS%" -NoProfile -Command "Get-ChildItem -LiteralPath $env:DT_ROOT -Recurse -File | Unblock-File" >nul 2>&1
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%PS1%" -Mode register >"%LOG%" 2>&1
if errorlevel 1 (
  type "%LOG%"
  echo.
  echo   This does not work on this PC either: company rules block both ways.
  echo   Nothing was changed. You can still bring files into the tool:
  echo    - drag a .dtool drawing, a PDF or a picture from Explorer onto the open tool,
  echo      or use Open and Import in the tool;
  echo    - screenshots: copy them, with Greenshot choose "Copy to clipboard",
  echo      then click into the tool and press Ctrl+V.
  goto end
)
set "WAY=ps"

rem ---- Greenshot's menu ----
:greenshot
echo   Step 3 of 3: Greenshot ...
if not exist "%APPDATA%\Greenshot\Greenshot.ini" (
  echo   Greenshot is not set up for your Windows user, so this step was skipped.
  echo   If you start using Greenshot later, run Setup.cmd again.
  goto done
)
call :gs greenshot-add
if "%RC%"=="0" goto gsdone
if not "%RC%"=="2" goto gsmanual
echo.
echo   Greenshot is running. To add "Drafting tool" to its menu, setup closes
echo   Greenshot for a moment and starts it again.
choice /c YN /m "  Do that now"
if errorlevel 2 goto gsmanual
call :gs greenshot-add close
if "%RC%"=="0" goto gsdone
goto gsmanual

:gsdone
echo   "Drafting tool" is now in the menu Greenshot shows after a screenshot.
goto done

:gsmanual
type "%LOG%" 2>nul
echo.
echo   Greenshot was not changed. To add the entry yourself:
echo    1. Right-click the Greenshot icon next to the clock, choose "Preferences".
echo    2. Tab "Plugins": select "External command", click "Configure", then "New".
echo    3. Name: Drafting tool
rem no ( ) blocks around paths here: a folder name with brackets would end the block
if "%WAY%"=="ps" goto gsmanualps
echo       Command: %EXE%
echo       Argument: "{0}"
goto gsmanualend
:gsmanualps
echo       Command: %PS%
echo       Argument: -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%PS1%" "{0}"
:gsmanualend
echo    4. OK, OK. The steps are also in README.md.
goto done

:done
echo.
echo   Done. Try it: double-click a .dtool drawing in Explorer.
if "%WAY%"=="ps" echo   With the PowerShell way a black window may flash up for a moment. That is normal.
goto end

rem runs a Greenshot step with the way that works here; RC = its exit code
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

:end
del /f "%LOG%" >nul 2>&1
echo.
pause
