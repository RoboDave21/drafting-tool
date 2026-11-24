# The desktop app: releasing and testing it

Part of the handover notes: start at [START.md](START.md). The rest of testing (which tests, cleaning up, Git):
[testing.md](testing.md).

`electron/` wraps the same files; the web app itself needs **no build** (double-click `index.html` as always). `main.js`:
the window (no menu, the page's title plus the version, the close question, closed system folders in Save / Open, web links
to the browser, which tool files start and the fallback); `preload.js`: `window.dtNative` (`{ app: 'desktop', version,
ready, settings, update }`, absent in the browser; the Settings window, `js/settings.js`); `updater.js`: every update step, both
layers (`state()`, `check()`, `apply()`, `onChange()` for the Settings window); `prefs.js`: the app's own settings
(`settings.json`: automatic check, hardware acceleration, last check; read before the window opens); `toolpack.js`: the small package (packs it in the release build, checks and unpacks it in the app); `package.json`:
the version and the installer (NSIS per user; `appId` never changes, or Windows sees another program). The web files go into
the app unchanged (`extraResources`: `index.html`, `js/`, `css/`, `lib/`, the icon) and into the package (`FOLDERS` in
toolpack.js): a new folder the page loads must be added in both. The inline script after the last script of `index.html`
(`dtNative.ready()`) must stay: without it every package counts as broken. How the updates behave: row "Small updates" in
[features/windows-desktop.md](features/windows-desktop.md).

**A new release: only when David says "Release it"** (the master chat or a session then publishes). Raise `"version"` in
`electron/package.json` (and the two in `package-lock.json`), commit, push, then `git tag v1.0.4` and
`git push origin v1.0.4`. Pushing a change of `.github/workflows/` needs a key with the workflow permission. GitHub Actions
(`.github/workflows/release.yml`, a Windows machine) checks the tag against the version and decides with
`.github/release-kind.js` whether the app changed: `electron/` changed since the release marked "latest" (version numbers
do not count) = an app release (`app=true`), otherwise a tool-files release. It makes a draft in the private
`RoboDave21/drafting-tool-releases`, writes the read-only key (secret `RELEASES_READ_TOKEN`) into `electron/update-key.js`
inside the build only and builds the installer for every release. An app release: electron-builder uploads
`Drafting-Tool-Setup-<version>.exe`, its `.blockmap` and `latest.yml` (`--publish always`); a tool-files release: built with
`--publish never` and only the `.exe` uploaded (`gh release upload`; never `latest.yml`, which electron-builder writes into
`dist` either way). Always `Drafting-Tool-Files-<version>.zip` and `tool.json`; then it checks the count (5 or 3) and
publishes, an app release as "latest", a tool-files release not (`--latest=false`). About 3 minutes either way. Every installed copy finds it at its next start. Watch it with `gh run watch`. A failed run publishes
nothing (a draft may remain: delete it with `gh release delete`): fix, delete the tag (`git push origin :v1.0.4`), tag
again. Never publish a package that was not tested; the last published release must be a good one. Keys are never printed,
logged or committed.

**Building on this PC** (no key, so no update check): copy `index.html`, `js`, `css`, `lib` and
`electron` into the round folder (never `node_modules` in the project), there `npm install` and `npx electron-builder --win
nsis --publish never` (`--dir`: only the unpacked app), with `npm_config_cache`, `ELECTRON_CACHE`, `ELECTRON_BUILDER_CACHE`,
`TMP` and `TEMP` in the round folder. A 504 while it downloads is GitHub's: run it again.

**Testing it** with real mouse and keys: start `Drafting Tool.exe --remote-debugging-port=<port>` (an unpacked one also with
`--user-data-dir=<round folder>`) and drive the page through DevTools as in Edge. The native dialogs (Save, Open, the message
boxes) through Windows messages to their controls: `EnumChildWindows` of the dialog (class `#32770`), `WM_SETTEXT` on the
file name field (id 1001 in Save, 1148 in Open), `BM_CLICK` on button id 1, message box buttons by their text. UI Automation
misses half of the Save dialog while the screen is locked; this PC's Windows is German ("Speichern unter", "Dateiname:");
a classic question box (the uninstaller's "Are you sure", process `Un_A`) takes `WM_COMMAND` with the button's id to the
dialog, not `BM_CLICK`. The update: install the older release, publish the newer, start the older normally (no switches):
the question comes within a minute; the log is `%APPDATA%\Drafting Tool\update.log`.
**Testing its files** (round 108): the test app from the project folder (`electron.exe "<project>\electron"
--remote-debugging-port=<port> --user-data-dir=<round folder>\ud1`, the `electron.exe` of a round folder's `npm ci`): Save
and Open windows as above (their folder: the UI Automation name starting `Adresse:`); Electron's message boxes are task
dialogs whose buttons are not windows: send `TDM_CLICK_BUTTON` (`0x466`) with 100 + the button's place (0 = the first) to
the dialog. A second start with a file = a double-click or Greenshot: the same `electron.exe`, app folder and
`--user-data-dir` with the file's path last. A real double-click: `Start-Process <file.dtool>` once an installer with
`.dtool` is installed; never install over David's app: build the installer in the round folder with its own `name`,
`productName`, `appId` and `shortcutName` (e.g. "Drafting Tool E3 Test"), install it with `/S`, uninstall it with its
`Uninstall … .exe /S` and delete its `%APPDATA%` folder. Closing: `(Get-Process -Id <pid>).CloseMainWindow()`, then the
question's `Close`. The window's place: `MoveWindow` from a script (PowerShell's coordinates are those at 100 %); a size
above the screen's is cut to it at the next start. Greenshot: test the settings edit on a copy; a real `Add to Greenshot`
closes his Greenshot for a moment, so keep a copy of `Greenshot.ini` and put it back (Greenshot closed) afterwards. Save
test drawings into a folder under `C:\Users\David Grbic\` (AppData is refused) and delete it at once.

**Testing the window frame** (round 111): send `WM_NCHITTEST` (0x84) for points of the page (screen pixels: the
client origin from `ClientToScreen` plus CSS × scaling, from a DPI-aware script): 2 = grab (caption), 8 / 9 / 20 = the
buttons (9 = maximise also brings the snap layouts), 12 = the top resize edge, 1 = the page. Then a double-click as
`WM_NCLBUTTONDBLCLK` with that answer, the window menu as `WM_NCRBUTTONDOWN` + `WM_RBUTTONUP` (Chromium shows it on the
button-up; its window has the class `#32768`). `--force-device-scale-factor` mixes a forced page scaling with Windows'
real one for the frame: test the frame at the screen's own scaling only. **Its pixels** (round 142): Windows' buttons are not in the page, so measure them on a screen image of a window the script started (`Graphics.CopyFromScreen` of the window's `DwmGetWindowAttribute` 9 rectangle, the window in front: minimise the other one); `PrintWindow` gave a stale picture (the bar still in the old colours). Maximise and restore it with `ShowWindow` 3 / 9. A locked screen (LogonUI, `query user` says
disconnected) stops painting: no screen images, no wheel or media events, no cursor.

**The test app** "Drafting Tool (test)" (David's PC; agreed in round 108): a shortcut on the desktop and in the Start menu
that starts the desktop app from the project folder with the files as they are now, beside the installed app (its own data
folder `%APPDATA%\Drafting Tool (test)`, its own lock, no update check, "(test)" in the title; how: row "Test app" in
[features/windows-desktop.md](features/windows-desktop.md)). David tries desktop-only features there before a release.
To create it again (a new PC, or Electron's version in `electron/package.json` changed): in a round folder copy
`electron/package.json` and `package-lock.json`, `npm ci` there (with the caches in the round folder as above), then
`node tests/test-app.js "<round folder>\node_modules\electron\dist"`: it copies Electron's program (about 360 MB) to
`%LOCALAPPDATA%\Programs\drafting-tool-test` and writes the two shortcuts. Removing it: that folder, the two shortcuts
`Drafting Tool (test).lnk` and `%APPDATA%\Drafting Tool (test)`. Its Greenshot entry (if David adds one) is
`Drafting Tool (test)`.

**Testing a change of the release workflow without a release** (round 139): a clone of the project in the round folder
with the change committed there, tags at the two kinds of starting point; run every `run:` step of `release.yml` in bash
as Actions does (`bash --noprofile --norc -eo pipefail`, in `electron/`, `${{ steps.kind.outputs.* }}` filled in from
`GITHUB_OUTPUT`) with `gh`, `npm` and `npx` replaced by small scripts that record what is uploaded and published, and
`release-kind.js`'s `gh release list` answered by a `--require` hook; git, node and toolpack.js stay real. **The
installer's choice:** in the round copy only, let `get()` in updater.js take `DT_UPDATE_API` too
(`forceDevUpdateConfig = true`, `autoDownload = false`, `setFeedURL` with `host: '127.0.0.1:<port>'`, `protocol: 'http'`:
electron-updater then asks `/api/v3/repos/…/releases/latest`), and let the stand-in feed answer that with the release marked
latest; set the copy's `package.json` version to the installed version to play. The log shows `Found version` or `is not
available`.

**Testing small updates without publishing:** the unpacked app (`electron.exe .` in the round folder copy, so never an
installed one) reads a local stand-in for GitHub when `DT_UPDATE_API=http://127.0.0.1:<port>` is set: a small Node server
that answers `/repos/RoboDave21/drafting-tool-releases/releases` with one release per folder (`v1.0.3/` holding the output
of `node electron/toolpack.js pack <folder with the tool files> <out> 1.0.3 1.0.2`) and serves each asset by a redirect, as
GitHub does. Start it with `--user-data-dir=<round folder>` (its unpacked packages and `state.json` with the broken ones
then land there). Broken packages to try: a syntax error in a script, an `index.html` without the ready line, a changed
byte in the zip, a `tool.json` that needs a newer app, the app ended while it tries a version. An installed copy that is
open (a window title with `*` = unsaved) belongs to David: never close it; an installer update closes running copies.
The round folder lies under AppData, which Save refuses: save test files into a folder under `C:\Users\David Grbic\` and
delete it at once.
