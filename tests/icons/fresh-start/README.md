# A fresh start with other AIs (2026-11-22)

David's decision after round 121: no more rounds on the icons here. Two other AIs (ChatGPT, Gemini) each build their own
icons and their own method from zero. They get **only** the three files below: no history, no earlier sets, none of his
verdicts, no hint at how the app draws its icons now.

- [prompt.md](prompt.md): the text he sends. It also gives them the freedom to change an icon's shape.
- [icons-reference.svg](icons-reference.svg): the 26 icons of the left toolbar and the top bar as plain vector shapes,
  drawn fresh for this (each its own nested svg with its name and its box of 20, 18 or 16 units, shown 8 times enlarged).
  The shapes are ideal outlines, not the app's drawings: nothing in them is fitted to a pixel grid. Sharp corners on the
  angular shapes, a chain line as the pipe's centre line, a round dot on the construction line, a real arrow in the conveyor.
- [icons-reference.png](icons-reference.png): a picture of that sheet.

`make-reference.py <svg file>` writes the sheet (the shapes are in it); the picture is a screenshot of the sheet.

What comes back (per AI: its method, `icons.html`, the icons to paste) goes into a folder of its own here, for example
`astra/` and `argon/`. He judges the two pages on his screens (2K at 100 %, 4K at 150 %); the method he picks is then
brought into the app in one round.

## What came back

- [opus/](opus/icons.html): Opus 5.5 (high), 2026-11-22, started on his wish in an empty folder with only the three files
  (its log checked: it read and wrote nothing outside that folder). Its page `opus/icons.html`, its method `opus/method.md`,
  the icons `opus/icons.js`, what it changed and where it is least satisfied `opus/changes.md`. Not judged by the master chat.

