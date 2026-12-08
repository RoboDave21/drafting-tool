# Drafting Tool

A drawing tool for rough, scaled layout sketches (for example biogas plants) on top of a PDF plan.
It runs in the browser, or as a Windows program (next section). Your drawings are never sent to the internet.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**In short:** import a PDF plan, a screenshot or an image, set its scale, and sketch on it in real units:
rectangles, polygons, circles, polylines, pipes and conveyors, dimensions, text, callouts and revision clouds,
with AutoCAD-like snapping, trim / extend / offset, arrays and exact typed sizes. Export to PDF with real,
searchable text. No installation and no account needed; the plain browser version is a folder of HTML and JavaScript files.

## The desktop app (Windows)

The same tool as a Windows program; it updates itself.
1. Download the newest `Drafting-Tool-Setup-<version>.exe` from [the releases](https://github.com/RoboDave21/drafting-tool-releases/releases) (take the release at the top, with the highest number) and double-click it.
2. If Windows shows "Windows protected your PC": `More info`, then `Run anyway` (the installer is not signed yet).
3. It installs into your own user folder, without administrator rights, and starts. `Drafting Tool` is then on the desktop and in the Start menu.

**The window:** it has no title bar; the tab row is the top of the window. Minimise, maximise and close are at the right end of the tab row, in the light or dark colours of the tool, and work like in any Windows program (resting on maximise shows Windows' snap layouts). To move the window, grab the free space right of `+` (it always stays free, also with many tabs) or, when the window is maximised, the thin strip above the tabs. A double-click there maximises or restores the window, dragging it to a screen edge snaps it, dragging a maximised window pulls it back to its normal size, and a right-click opens Windows' window menu. In a window that is not maximised the very top edge resizes it, as in Edge.

**Updates:** at each start it looks for a newer version and downloads it quietly. Usually that is a small update of about 3 MB: "Version x.y.z is ready. Restart to use it." (`Later` = it is used the next time you start the tool). Only when the program itself changes it is the whole program (about 120 MB): "Version x.y.z is ready. Install and restart?" (`Later` = when you close it). If a new version does not start properly, the tool goes back to the version before by itself. The taskbar and Alt+Tab show the version that is running. The same is in `Settings` → `Updates` (the gear at the top right; a small blue dot on the gear means a new version is ready): the version, the state, `Check now`, one button that does what is needed (`Restart now` or `Install and restart`), the time of the last check and `Check for updates automatically` (off: it only looks when you click `Check now`).

**Advanced settings (only in the app):** `Hardware acceleration` (on: the graphics card helps drawing; switch it off if the window flickers or stays blank; it applies after a restart).

**Files (only in the app):**
- `Open`, `Save` and `Save as` use the Windows windows; they start in the folder you used last (`Save as` next to the drawing's own file). Not into system folders (e.g. AppData): the app says so and lets you choose another folder.
- Ctrl+S (or `Save`) saves straight into the drawing's file without asking: after `Open`, after a double-click in Explorer, after a drop onto the window, after the first `Save as`. The tab and the window title show the file's name.
- **Double-click a `.dtool`** in Explorer: it opens in the app, as a new tab if the app is already open (a drawing that is open already is just shown). The installer sets this up for your Windows user, with the app's icon on `.dtool` files; uninstalling removes it.
- **Recent drawings:** rest the mouse on `Open`: the last 10 drawings you opened or saved; a click opens one. One that was moved, renamed or deleted is greyed. `Settings` → `Files` → `Clear recent files` empties the list (the drawings stay where they are).
- **Your drawings come back:** at the start the app opens the drawings that were open when you closed it, in their order, saved ones from their files and unsaved ones from the crash backup (still unsaved, with their blue dot). `Settings` → `Files` → `Reopen last drawings` off: the app starts empty and offers unsaved drawings as before (`Restore` / `Discard`).
- The window keeps its place, size and maximised state.
- **Keys:** Ctrl+T a new drawing, Ctrl+W closes the drawing's tab (asks if it is not saved), Ctrl+Shift+T opens the tab you closed last again, as it was (also its undo). In Edge these keys stay Edge's.

**Greenshot (only in the app):** `Settings` → `Files` → `Add to Greenshot` puts `Drafting Tool` into Greenshot's menu (only when you click it). If Greenshot is running it asks first, closes Greenshot for a moment and starts it again; Greenshot's settings from before are kept as `Greenshot.ini.before-drafting-tool` in `%APPDATA%\Greenshot`. If Greenshot is not installed, it says so. After a screenshot choose `Drafting Tool` in Greenshot's menu: the screenshot opens in the app as a new drawing with the screenshot as its plan (the scale question follows).

**Good to know:** Drawings stay where you save them, also on update or uninstall. Settings, recent drawings and crash backup are separate from Edge's: to take your settings along, use `Settings` → `Advanced` → `Export…` in Edge and `Import…` in the app.

**Uninstall:** `Settings` → `Apps` → `Installed apps` → `Drafting Tool` → `…` → `Uninstall`. It also removes the link of `.dtool` files to the app.

## Install and start (in the browser)

Nothing has to be installed. The tool is a folder of files that your browser opens.

**Get it onto a PC**
1. Open the project page on GitHub, click the green `Code` button and then `Download ZIP`.
2. Right-click the downloaded ZIP file, choose `Extract all…`, and pick a fixed place, for example `C:\Users\<your name>\Programs\drafting-tool`. Do not start the tool from inside the ZIP file.
3. Double-click `index.html` in that folder. It opens in Edge or Chrome (use one of these two; Firefox works but has no proper "Save" dialog).
4. Handy: right-click `index.html` → `Send to` → `Desktop (create shortcut)`.

**Keep your drawings outside the tool folder**, for example in `Documents\Drawings`. Then updating the tool never touches them.

**Update to a newer version:** download the ZIP again, delete the contents of the old tool folder and extract the new ZIP into it. Drawings, settings and the crash backup are not affected.

**Share it:** copy the whole tool folder, for example to OneDrive.

**Opening files**
- `Open` opens a saved drawing (`.dtool`) in a new tab. `Import` brings in a PDF page or an image (see "Plans and objects" below). A PDF with several pages first asks `Which page?`: type the page number (or Up / Down, the mouse wheel), then Enter.
- Or drag a file from Windows Explorer onto the open tool: a `.dtool` drawing opens (and `Save` then saves straight back to that file, like after `Open`), a PDF or an image lands where you drop it.
- Screenshots: copy them and press Ctrl+V in the tool. With Greenshot, choose `Copy to clipboard` in the menu that appears after the screenshot (or set it as the standard action in Greenshot's settings), then click into the tool and press Ctrl+V.
- **How it comes in decides nothing:** `Import`, a drop, Ctrl+V and Greenshot all do the same. Into an **empty drawing** a PDF page or an image becomes a **plan** to draw on and the tool asks its scale; into a drawing that has anything in it, it becomes an **object** you can place anywhere. Right-click it to switch: `Use as plan` / `Use as object`.
- In the desktop app also: double-click a `.dtool` drawing in Explorer, or choose `Drafting Tool` in Greenshot's menu (see "The desktop app").

## How to use it

The manual is one file per topic. A name in quotes (for example "Arrange") is one of the sections listed here, after its file.

- [The screen, the bars and the keys](docs/manual/basics.md): Small panels that open on hover; Which bar holds what; Tips; Interface font; Right-click menu; Settings; Repeat with Space; Bottom bar; Move around; Keyboard shortcuts; Dialogs.
- [Drawing shapes, text and dimensions](docs/manual/drawing.md): Draw; Rectangle and polygon buttons; Circle and oval; Typing exact sizes while drawing (like AutoCAD); Drawing font; Revision cloud; Text; Dimension; Bent line (bow); Callout (N); Height marks; Freehand line.
- [Polylines, pipes and conveyors](docs/manual/lines-pipes.md): Polyline (one continuous line, for pipe runs); Pipe (I); Conveyor (U).
- [Style: the style bar, shadows and hatches](docs/manual/style.md): Style; Shadow; Hatch.
- [Selecting, sizes, arranging and changing shapes](docs/manual/modify.md): Exact sizes; Position (X and Y); Handles; Mouse pointer; Several shapes at once; Arrange; Array; Resize; Cut, Extend and Offset (like AutoCAD's TRIM, EXTEND and OFFSET); Edit points.
- [Snapping, measuring and helper lines](docs/manual/snapping.md): Coordinate axes and zero point; Snap: straight lines that stop on an object, and crossings; Snap: lengthen or shorten a line without changing its angle (like AutoCAD's "extension"); Snap: guides while drawing (90°, straight on, horizontal, vertical); Snap; Measure; Construction lines; Snap point.
- [Plans, PDFs and images](docs/manual/plans-images.md): Images (screenshots); Cut a piece out of a plan; Plans and objects; PDF lines; A second version of a layout; Auto sizes in the plant.
- [Tabs, saving and export](docs/manual/files-tabs.md): Tabs; Presentation window; Save; Crash backup; Export; Reload (Ctrl+R or F5).

## Known limits

- In PDF exports the plans are an image (at the resolution you chose), not vector lines. Text uses Arimo, embedded in the PDF (a PDF with text gets about 28 KB bigger per text style used, for example regular and bold about 58 KB), as real, searchable text, also with ≈, Greek letters and the like; only a line with a character Arimo lacks (✓, emoji) becomes a sharp image.
- After zooming far in, or moving to a new place, a detailed PDF plan can look soft until you hold still for a few seconds and it is redrawn.
- The lines of a PDF plan are at least as thick as the `PDF lines` setting; very fine details of a dense plan can run together with thick values. Type a smaller value.
- Sharp plans need memory: with an A0 plan the browser tab can use up to about 1.5 GB (less on PCs with little memory).
- Snapping works on your own shapes and the corners and edges of the plans, not on the lines inside a PDF plan.
- Combined shapes cannot hold a label and have no angle field; turn them with the round handle.
- Pasting works with screenshots (images). Copying objects directly out of AutoCAD (its own Ctrl+C) does not reach the browser; take a screenshot instead. A screenshot with a coloured background (AutoCAD's dark blue): use `Lines` → `Invert` and `Background` → `Auto` (or a white AutoCAD background and `Background` → `White`).
- In the browser, Windows cannot hand a file to the tool (double-click on a `.dtool`, Greenshot's menu): that is the desktop app's. In Edge, drag the file onto the tool or use `Open`; screenshots with Ctrl+V.
- An older copy of the tool shows text of newer drawings at the wrong size and cannot show free shapes (Edit points) or snap points: update the tool folder on every PC you use.
- Black and white is a hard cut: a line whose grey is close to the level can look broken. Raise `Turns black` until it is solid.
- X and Y are measured from the zero point; moving or turning a plan does not move the zero point with it (set it again with the cross button next to `Axes`).
- Shadows on the screen are images that are made again after you zoom; right after a zoom step a soft shadow can look a little blurred for a moment. A very large object with a soft shadow, zoomed in far, has a softer shadow edge than at normal zoom.
- In the PDF, the shadow of a text label inside a filled shape that has a hard shadow is a little darker than the rest of the shadow where they overlap (mostly hidden under the shape itself). Images without see-through parts cast the shadow of their whole rectangle (or free-shape outline) in the PDF (hard shadow); images with a see-through `Background` get a shadow image that follows what is left, as in the PNG.
- Where a construction line crosses a circle, an ellipse or a curve, the snap point is on the outline as the tool works with it inside (a circle as 40 short straight pieces), so it can lie up to 0.3 % of the radius inside the true circle (3 cm on a circle of 10 m radius). Crossings with straight edges are exact. Only crossings in view are found.
- A revision cloud turned into a free shape keeps its bumps exactly, but its label then keeps the normal margin of a rectangle, not the extra margin inside the bumps.
- An array that was turned as a whole and is then changed with `Edit array…` (rectangular arrays only) is laid out straight again, along X and Y. A polar array turned as a whole keeps its circle.
- Pipes are drawn in plan view only (no flanges, reducers, tees or 3D); a corner turned back on itself gets a sharp corner, marked red. A pipe whose size is not in your table any more keeps its stored values.
- A hatch on the screen, between "zoomed far out" and "close up", is drawn from small repeating pictures of the pattern (so hundreds of hatched shapes stay smooth); it can look a touch softer than the same hatch close up or in the PDF, which are exact lines. A hatch does not cast a shadow of its own (the shape's shadow is that of its outline and fill). `Fill inside` (the areas of an image) gets no hatch.
- `Fill inside` works on images, not on plans. Very large images (over 40 megapixels) get no fill; on a 4K screenshot a change of the gap takes about a second, other changes less.
- `Fill inside` sees what is enclosed in the image itself: lines of the image that are cut away by a crop still close areas, and an area cut open by a crop is still filled.
- Cutting a piece out of a free-cropped plan (scissors) takes the whole rectangle under the frame, also what the outline hides.
- Offset: a parallel copy does not remove the small loops a copy can get inside a tight bend (for example a polyline zigzag offset by more than its pieces are long); cut them away with Cut. Copies of freehand lines follow every little bend of the line. Combined shapes are only cutting edges, they are not cut themselves.
- Cut and Extend stop at the outline of images and plans, not at the lines inside a PDF plan.
- No layers or template library yet. See [`docs/open-items.md`](docs/open-items.md) for the plan.

## Continuing the project

The code is kept in the private GitHub repository https://github.com/RoboDave21/drafting-tool.
To continue in a new chat or with another AI, give it the repository or this folder and ask it to
read [`docs/START.md`](docs/START.md) first. That file and the files it points to contain the decisions, the feature list,
the open items, the plan and a description of the code. AI tools that read `AGENTS.md` or `CLAUDE.md` are pointed there
automatically.

**Icon editor** (a helper page, not part of the tool): you tune the icons' pixels at Windows 100 % and hand back one file;
how it works: [`tools/icon-editor/README.md`](tools/icon-editor/README.md).

## Contributing

Bug reports, ideas and pull requests are welcome. Please open an issue first for larger changes.

## License

The Drafting Tool's own code is released under the [MIT License](LICENSE).
Bundled libraries and fonts keep their own licenses: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
