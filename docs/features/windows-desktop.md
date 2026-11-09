# Windows and the desktop app

Part of the handover notes: start at [START.md](../START.md). This file holds how the tool lives on Windows: the
helpers (`Setup.cmd`, `SetupSave.cmd`: double-click on a `.dtool`, the own window, Greenshot, a double-clicked drawing
joining an open window) and the desktop app (Electron: installer, releases, small updates). Saving, opening, export, tabs
and the crash backup: [files-export.md](files-export.md); releasing and testing the app: [testing.md](../testing.md),
"The desktop app"; its Settings window: [ui-bars-keys.md](ui-bars-keys.md), "Settings window".

## Features

- **After the one-time `Setup.cmd`:** a double-click on a `.dtool` in Explorer opens it (own blue icon) in the tool's own
  window (Edge without tabs or address bar, started from the `Drafting Tool` shortcut on the desktop or in the Start menu;
  a double-clicked drawing joins an open window); Greenshot's menu entry "Drafting tool" opens a screenshot as a picture in
  a new drawing. `SetupSave.cmd` (optional) registers a second helper that also hands over the file's path, for the first Save.
- **Desktop app** (Windows, `electron/`): the same tool as an installed program in its own window that updates itself;
  Save and Open as in Edge; no double-click on a `.dtool` yet ([README.md](../../README.md), "The desktop app"). Its
  update state, the automatic check and hardware acceleration are also in the Settings window
  ([ui-bars-keys.md](ui-bars-keys.md), "Settings window").

## Decisions

| Topic | Decision |
|---|---|
| Own window (round 9, step 1 of 2) | The helper starts Edge with `--app=<url>`: own window without tabs or address bar, own taskbar button with the favicon (`windows/drafting-tool.ico`). Setup adds "Drafting Tool" shortcuts (desktop, Start menu) to the helper without a file. Always Edge, not the default browser: Firefox has no File System Access API (Save would only download), and app windows need a Chromium browser. Step 2, only if the user wants it later: Electron (real file access, Ctrl+S into the double-clicked file, an installer; costs: build per change, 100-150 MB, Electron updates every ~8 weeks). He chose to try step 1 first. |
| Desktop app (round 103, Electron step 1 of 3) | Why: his IT blocked `Setup.cmd` and its helpers on his work PC; Electron apps install per user without admin. `electron/` wraps the same `index.html`, copied in unchanged (no build of the web app): one window, no menu bar (Alt stays the tool's key), the page's title plus the version, context isolation, no Node in the page (`window.dtNative` = `{ app, version }` only), one app at a time (a second start brings the window to the front). Electron shows no question of its own for unsaved drawings, so the app asks "Close the Drafting Tool?" (Close / Cancel); a Save or Open into a folder Chromium keeps closed (AppData, Program Files …) says "This folder cannot be used" and opens the dialog again, like Edge (Electron would wait silently). Installer: NSIS per user (`%LOCALAPPDATA%\Programs\drafting-tool`), shortcuts on the desktop and in the Start menu (on a PC with `Setup.cmd` they replace the helper's shortcuts of the same name; a double-clicked `.dtool` still opens in Edge), unsigned for now, publisher and © David Grbic. Releases private (his decision: going private later would stop the updates of every copy) in `RoboDave21/drafting-tool-releases`, read with a read-only key put in only by the release build. Updates at start, all in `electron/updater.js` for the Settings window to come: row "Small updates". Releasing and testing: [testing.md](../testing.md), "The desktop app". |
| Small updates (round 105, Electron E2a; his wish: small and silent like Obsidian) | Two layers. **The tool files** (`index.html`, `js`, `css`, `lib`) come with every release as a package of about 3 MB (`electron/toolpack.js`): a plain zip without any program (passes company filters that block `.exe`, even inside zips) and `tool.json` (version, size, SHA-512, the app version it needs). At each start the app lists the releases, downloads the newest package it can use, checks size and SHA-512 (and every file's CRC), unpacks it into `%APPDATA%\Drafting Tool\tool\<version>\` and says "Version x.y.z is ready. Restart to use it." (Restart now / Later = the next start; Restart now with unsaved drawings asks the close question first, Cancel cancels the restart). At start the newest unpacked version is tried first, the copy inside the app always last; the page reports ready (`dtNative.ready()`, an inline script after the last script of `index.html`); no ready within 20 s, an uncaught error, a page that does not load or a start that never finished (the app ended while trying) = that version is never used again, the next one starts at once. The running version and the one before it are kept, older ones deleted. **The app itself** (Electron, `electron/`): the installer, only in releases where `electron/` changed (`.github/release-kind.js`, version numbers do not count); those releases alone are marked "latest", the only release electron-updater reads, so a release with only tool files never offers an installer. No partial installer download (it fails on private releases). Only from the private releases repository with the same read key; the window title and `dtNative.version` show the version of the tool files running. **Settings, Updates** (round 106): the same state, `Check now` (a second check while one runs waits for that one; a downloaded installer is not looked for again), one button (`apply()`: the installer first, else Restart now); `Check for updates automatically` off = no check at start; the time of the last check is kept. |
| Save into a double-clicked drawing (round 16e, his choice "the small helper, separately") | A page cannot open its save window in a given folder (`startIn` takes only handles and well-known folders; `suggestedName` loses path separators), so the first Save of a double-clicked drawing puts the user into the last folder of the tool's dialogs. Chosen over Electron: a second helper `windows/DraftingToolSave.cs`, built and registered by its own `SetupSave.cmd` (he wanted Setup.cmd untouched, to test on the work PC which of them works). It does what DraftingTool.exe does for a file plus `path` in `DT_INBOX`; its `/register` only changes the open command of the `DraftingTool.Drawing` file type. The page keeps `DT.filePath` per tab (also in the reload copies); the first Save without a file handle writes the path to the clipboard (inside the Save click / Ctrl+S) and says "Ctrl+V, Enter, Yes" while the save window is open; once saved with a handle the path is dropped. No PowerShell variant. Setup.cmd again = back to the first helper. |
| Open from Windows (round 9, agreed; round 10 Greenshot as a picture) | A `file://` page cannot be handed a file by Windows nor read one, and "Open with Edge" only shows the JSON. Chosen: a small helper in the folder, built on each PC by `Setup.cmd` with the C# compiler that ships with .NET Framework 4 (every Windows 10 / 11): no admin, no download, only `HKCU`, undone by `Uninstall.cmd`. It copies the file into `inbox/<id>.js` (a classic script loads on `file://`, `fetch` does not) and opens `index.html?inbox=<id>` in Edge. If the company blocks the built program, the same as a PowerShell script (`-ExecutionPolicy Bypass` for that process only). Greenshot's entry opens the screenshot as a picture in a new drawing, without a scale question (lock it to keep it fixed). Always Edge, always a new tab. Rejected: installing as a browser app from GitHub Pages (a private repo needs a paid plan). **His report, 2026-11-07:** `Setup.cmd` worked on his work PC, then his IT department blocked it; hence the desktop app (row "Desktop app"). |
| Double-click into an open window (round 14) | A page cannot bring its own window to the front (focus stealing is blocked), so sending the file to the open window would hide it behind others. Instead the new window (started by Windows, so in front) takes over all drawings of an open window through a `BroadcastChannel` (works between Edge app windows on `file://`) and the old window deletes its backup copies and closes itself (`window.close()` is allowed for a window with history length 1, which app windows have). No answer within 0.7 s, or the old window is busy (dialog, file dialog, text editing) → the file opens alone as before. Without the hand-shake ack the old window keeps its drawings. |

## How the code works

### Opening files from Windows (windows/, Setup.cmd, io.js)
- **Hand-over.** Explorer (`"DraftingTool.exe" "%1"`) or Greenshot (`"{0}"` = its temp PNG) start the helper with a path. It
  reads the file, writes `inbox/<yyyyMMdd-HHmmss-xxxxxx>.js` containing `window.DT_INBOX = {id, name, data: base64}` (ASCII
  only, names escaped as `\uXXXX`), deletes hand-over files older than 3 minutes, starts `msedge.exe
  "file:///…/index.html?inbox=<id>"` (Edge from App Paths in HKCU / HKLM, then Program Files, then `microsoft-edge:`), waits
  3 minutes and deletes its file. Without a path it just opens the tool. `fromInbox` (io.js) removes the parameter with
  `history.replaceState`, loads the script, and passes a `File` to `importFile` in a new, empty tab (`.dtool` opens, a PDF or
  a picture becomes its Plan with the scale question, round 81). Missing file → toast.
- **Own window:** Edge is started with `--app="<url>"` (also without a file, from the shortcuts). Shortcuts `Drafting
  Tool.lnk` on the desktop and in the Start menu programs folder are written by register (WScript.Shell) and removed by
  unregister.
- **Registration** (`/register`, `-Mode register`): `HKCU\Software\Classes\.dtool` → `DraftingTool.Drawing` (name,
  `DefaultIcon` = the .ico, `shell\open\command`), plus `.dtool\OpenWithProgids`; removes the "from the internet" mark from all
  files in the folder; `SHChangeNotify` so Explorer shows the icon. Unregister only removes `.dtool`'s default if it is ours.
- **Greenshot** (`/greenshot-add|remove [close]`): edits `%APPDATA%\Greenshot\Greenshot.ini`, section `[ExternalCommand]`
  (name in `Commands=`, `Commandline.Drafting tool`, `Argument.Drafting tool`, `RunInbackground.Drafting tool=True`); keeps
  everything else and the file's BOM; first copy kept as `Greenshot.ini.before-drafting-tool`. Greenshot rewrites the ini
  when it exits, so it is only edited while Greenshot is closed: exit code 2 = running, `Setup.cmd` asks, then the helper runs
  `Greenshot.exe /exit`, kills it after 15 s, edits, starts it again.
- **Setup.cmd flow:** stop waiting helpers (so the exe can be rebuilt), find `csc.exe` (Framework64, then Framework), build
  `/target:winexe` with the icon, run `/register` as the test that the program may run. Any failure → delete the exe, unblock
  files via `powershell -Command` (not subject to the execution policy), then `open-file.ps1 -Mode register`, which first
  tests writing a hand-over file. Both fail → plain message, nothing registered. `Setup.cmd /powershell` forces the second
  way (for testing). Exit codes of both helpers: 0 done, 1 failed, 2 Greenshot running, 3 no Greenshot settings.
- **Pitfalls found:** a batch file waits for a GUI program and gets its exit code. `%VAR%` inside `( … )` blocks breaks when a
  path contains `)`, so the messages with paths use `goto`. Batch files need CRLF (labels fail with LF). Greenshot redirects
  the helper's output and copies a URL found in it to the clipboard, so opening a file must print nothing. PowerShell's
  `Remove-ItemProperty -Name '(default)'` fails; use `RegistryKey.DeleteValue('')`. `open-file.ps1` must stay ASCII. The C#
  compiler of Windows only knows C# 5 (no `$""`, `?.`, `nameof`). Under Git Bash, `csc` switches like `/out:` are mangled
  into paths; call it from cmd or PowerShell.
