# _reference: read only

Inputs for building PanPan. Nothing in this folder is part of the app, and the app never imports from it. Do not edit these files.

## class-diagram/

| File | What it is |
|---|---|
| `class-diagram.md` | **Read this one.** The V4 class diagram as text: 93 classes with attributes, operations, relationships and notes. Changes from V2 are marked `← V3`, and changes from V3 `← V4`. |

The class diagram itself is drawn by hand by the team in draw.io and kept outside this folder. The module does not allow AI-generated UML diagrams, so AI tools never create or edit diagrams (use case, architecture, class or sequence) for this project.

## prototype/

The Claude Design prototype, version of 13 December 2026. It shows every screen, the look, the motion and the working rules. It runs only inside Claude Design, so it is a reference to port from, not code to copy.

| File | What it is |
|---|---|
| `PanPan Prototype.dc.html` | The whole app: 25 screens. The markup uses Claude Design's template syntax (`{{ }}`, `<sc-if>`, `<x-import component-from-global-scope="PanPan.Emoji">`). Read it for screen structure, classes used and wording. |
| `prototype-logic.js` | The script from that file, extracted so it is easier to read: data (`FAM`, `IT`, `SEED`, `RECIPE_DATA`, `RECIPE_INFO`, `MACRO_100`, `GOALS`, `seedLog`), rules (`toG`, `takeG`, `fmtAmt`, `halves`, the typo-tolerant search with `lev`, recipe scoring, scaling, undo), mocks (`MOCKS`) and screen state. |
| `Intro.dc.html` and `intro-logic.js` | First-run setup (5 screens: welcome, your kitchen, your macros, your recipes, all set). Built separately and not yet joined to the app. On the class diagram since V4 (IntroView, IntroController); built in Phase 7. |
| `ds/panpan.css`, `ds/screens.css` | The prototype's design system as it was. The app's copies are in `design-system/` (same rules; only file paths in comments differ). |
| `ds/bundle.js` | The prototype's React components and all icon drawings. Port the components to `design-system/components/` and the drawings to `design-system/icons/icons.js`. |
| `ds/panpan-logo.png` | The logo. The app's copy is `design-system/assets/panpan-logo.png`. |

## Where the prototype's mocks are listed

`MOCKS` in `prototype-logic.js` lists every feature that only looks real (receipt scanning, video import, label scanning, food database values, timers with the app closed, notifications, smartwatch, generated recipes, AR), where it appears and what a real build needs. Build each as a `Mock...` adapter that behaves the same way.
