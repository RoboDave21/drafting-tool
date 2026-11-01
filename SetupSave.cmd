@echo off
rem SetupSave.cmd - optional, after Setup.cmd: a double-clicked .dtool drawing also tells the tool
rem where it is, so the first Save can put that place into the clipboard (README, "Save into a
rem double-clicked drawing"). Uses its own small program (windows\DraftingToolSave.cs); Setup.cmd and
rem its helper are not changed. To go back: double-click Setup.cmd again.
setlocal
cd /d "%~dp0"
title Drafting Tool: save into double-clicked drawings
set "WIN=%~dp0windows"
set "EXE=%~dp0windows\DraftingToolSave.exe"
set "LOG=%TEMP%\drafting-tool-setup-save.txt"

echo.
echo   Drafting Tool: save into double-clicked drawings
echo   -----------------------------------------------
echo   Afterwards a double-clicked .dtool drawing remembers where it came from. The first Save puts
echo   that place into the clipboard: in the save window press Ctrl+V, Enter, then Yes.
echo   Only your own Windows user is changed. No administrator rights are needed.
echo.
if not exist "%~dp0index.html" (
  echo   SetupSave.cmd must stay in the Drafting Tool folder, next to index.html.
  goto end
)

echo   Step 1 of 2: building the small program ...
taskkill /im DraftingToolSave.exe /f >nul 2>&1
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo   The C# compiler of Windows was not found.
  goto failed
)
if exist "%EXE%" del /f "%EXE%" >nul 2>&1
"%CSC%" /nologo /target:winexe /optimize+ "/win32icon:%WIN%\drafting-tool.ico" "/out:%EXE%" "%WIN%\DraftingToolSave.cs" >"%LOG%" 2>&1
if not exist "%EXE%" (
  echo   Building the program did not work:
  type "%LOG%"
  goto failed
)

echo   Step 2 of 2: double-click on .dtool drawings uses it ...
"%EXE%" /register >"%LOG%" 2>&1
set "RC=%errorlevel%"
if "%RC%"=="0" goto done
del /f "%EXE%" >nul 2>&1
if "%RC%"=="4" (
  echo   Run Setup.cmd first: it sets up .dtool drawings. Then run SetupSave.cmd again.
  goto end
)
echo   Windows did not let the program run, probably because of a company rule:
type "%LOG%"
goto failed

:failed
echo.
echo   Nothing was changed. Double-clicking drawings works as before (if Setup.cmd was run);
echo   the first Save then just asks where to save.
goto end

:done
echo.
echo   Done. Try it: double-click a .dtool drawing in Explorer, change something and press Ctrl+S.
echo   To go back to how it was: double-click Setup.cmd again.

:end
del /f "%LOG%" >nul 2>&1
echo.
pause
