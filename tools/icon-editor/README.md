# Icon editor

A small helper page for the Drafting Tool's icons: you tune the last pixels yourself, at Windows 100 %, and hand back one
file. The app itself does not change; a later round puts your pixels into it.

## Open it

Double-click `tools\icon-editor\index.html` (Edge or Chrome). At work: GitHub → Code → Download ZIP, unpack it, then the
same file. Judge the pixels on a screen at Windows 100 % with the browser zoom at 100 % (Ctrl + 0): the page says so when
it is not.

## The screen

- **Top:** the groups (Left toolbar, Top bar and style bar, Menus, panels and dialogs, Field icons, Test sets, My new icons),
  `Previous` / `Next`, `New icon`, `Open file`, `Save file`, Light / Dark.
- **Below it:** every icon of the group at true size in its real button, on the light bar (top) and the dark bar (below).
  Click one to tune it. A small blue dot means you changed it.
- **Middle:** your pixels, enlarged, one square per screen pixel. Beside it: the app's drawing at 100 %, or what a screen at
  125 % or 150 % shows, or the test sets K, L, I and J. Under it: whether your pixels still match the drawing.
- **Right:** the icon as the app will show it, between its neighbours, normal, under the mouse and chosen, light and dark.
- **Left:** the colour, the strength, and what you can do with the whole icon.

The number of a square is how much of the full icon colour it shows, 0 to 100: a straight line of the app is 85, the core
of a bend up to 100.

## Mouse and keys

| | |
|---|---|
| Left click or drag | paint with the chosen strength |
| Right click or drag | empty the pixel |
| Mouse wheel over a pixel | 5 darker or lighter (with Shift: 1) |
| Alt + click | take that pixel's strength |
| Ctrl + Z / Ctrl + Y | undo / redo (each icon on its own) |
| Arrow keys | move the whole drawing one pixel |
| Page Down / Page Up | the next / previous icon |

`Mirror while painting` paints the other side too (for icons that are the same left and right). `Start from` puts the
app's drawing, a test set's or an empty grid in place of yours (Undo brings yours back); `Back to start` drops your changes
to the icon. `New icon` draws one on an empty grid (it appears in My new icons; only those can be renamed and deleted).

## Saving and handing it back

Every change is kept in this browser at once: you can close the page and go on later **on the same PC**. The browser's
memory does not travel to another PC; the file does.

`Save file` writes everything into **`drafting-tool-icons.json`**. The top bar says "Changes not saved to a file" until you
do. `Open file` opens it again, also on another PC (it replaces what the page has).

To hand it back: attach `drafting-tool-icons.json` in the chat with the master chat, or upload it on GitHub into the folder
`tools/icon-editor/`.

## For the sessions

- `index.html`, `editor.js`, `editor.css`: the page. It loads the app's CSS and icon files and the test sets by relative
  path and changes none of them.
- `iconmap.js`: `iconFromMap(map)`, the one renderer of a pixel map (also for the app in the next round); how it avoids the
  85 % mix and the tone curve a second time is written at its top.
- `app-icons.js`: every icon the app shows (where, which size, its neighbours, its drawing at 100 / 125 / 150 %), made by
  `node tools/icon-editor/collect.js`. Run it again after the app's icons change; the page says when its list is older.
- An icon is read by drawing what the app draws, at its real size, on a canvas the graphics card draws (as the screen does),
  once per colour; so the pixels are those of the PC the editor runs on.
