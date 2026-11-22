# Standalone icon candidate

Double-click **icons.html**. It is self-contained, with the method, shape changes, actual-size toolbars, four-background pixel enlargements, developer instructions and validation limits inside it. It makes no external requests. The app's current icons are unchanged.

- `icons.js`: the same reusable drawing code embedded in the page.
- `METHOD.md`: the one-page explanation and the procedure for another icon.
- `verify.js`: the requested browser checks, ready to run from the repository root with `node tests/icons/fresh-start/codex/verify.js`. It needs a working local Edge, Node 22+ and Python; Chrome can be selected with `DTEDGE` pointing at its executable. Outputs and temporary profiles go into the process's temporary directory under `claude/drafting-tool-rounds/round-122`. The helper removes each successfully launched browser's profile. Check a failed launch's own round folder before deleting it.

## Use in the app

Load `icons.js` as a normal script, or paste its contents into an ordinary script tag. Use an empty, borderless button with the desired CSS colour and background, then:

```js
DraftingIcons.mount(button, 'pipe');
```

Use 36 × 36 px left buttons and 24 px high top buttons. The script supplies a label for assistive technology. After a theme change or a layout change that moves a button without resizing it, call `DraftingIcons.refresh()`. Density changes, resizing and scrolling refresh automatically. Avoid CSS transforms and opacity on the icon or its ancestors. `DraftingIcons.bitmap(name, density, colour)` provides the transparent bitmap directly. Drawing functions are in `DraftingIcons.icons`.

The single physical pixel pen, including at DPR 1.5, is a deliberate candidate choice. An 18 CSS px icon at 125% uses 23 physical pixels (18.4 CSS px) in its nominal slot to prevent resampling. All other requested combinations are integral. The smoothing uses linear area coverage in alpha, without nonlinear tone changes.

## Validation status

Repeat the static checks with `node tests/icons/fresh-start/codex/verify.js --static`.

JavaScript syntax, embedded/external engine identity, all 26 drawing names and labels, native sizes, finite drawing coordinates at the three target densities and absence of external page resources: checked. The two inline scripts parse successfully.

**Browser rendering was not completed.** The existing headless driver failed to obtain a browser target in both Edge and Chrome before loading this page. The available browser tool blocks `file://` URLs by policy. No requested DPR/theme combination was visually inspected; no pixel or interaction pass is claimed. The script is supplied to make those checks repeatable on a machine where the browser can launch.

Most uncertain from the geometry: Hand (finger valleys), Pipe (dash-dot gaps in a small bend), Freehand (tight turns), Settings (small diagonal tooth edges), Measure (short diagonal ticks). These are anticipated limitations, not observed screen defects. The true-size weight at 150% also needs judgement on the actual monitor.
