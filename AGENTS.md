# Instructions for AI assistants

Read `PROJECT.md` completely before changing anything. It holds how the user wants to work, the
decisions, the feature list, the open items, the data format and the code structure.
`README.md` is the user manual.

The essentials:
- The user (David) is not a programmer. Agree in plain language on what a change should do, then
  build it, test it yourself in a browser, and hand over a version he can test. Do not explain code.
- Plain JavaScript, no build step, no modules. The app must keep working when `index.html` is opened
  by double-click (`file://`).
- After every finished change in the drawing call `DT.commit()` (undo step and redraw).
- When a round of changes is done: update `README.md` and `PROJECT.md` (features, history, open
  items), commit, and push to GitHub (`origin`, branch `main`).
- Never commit `.dtool` drawings or exported plans; they can contain customer data.
