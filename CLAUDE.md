# PanPan: rules for every session

PanPan is a kitchen inventory app for phones: what food you have and where, what is going off, shopping lists, receipt and label scanning, recipes, guided cooking and macros. It is being rebuilt from a Claude Design prototype into a maintainable app that follows the group's class diagram.

Before creating or moving any file, read `ARCHITECTURE.md`. Before touching anything visual, read the rules at the top of `design-system/panpan.css`.

The design rules are imported here so they load in every session: @design-system/CLAUDE.md

## Rules

1. **Stack.** The frontend is plain HTML, CSS and JavaScript ES modules: no React, frontend frameworks, npm packages or build step. Flask is approved for the backend prototype; it serves the existing frontend and a small JSON API backed by SQLite. The Fredoka font import at the top of `panpan.css` remains the only external frontend load. The frontend must still work from VS Code's Live Server and in any phone browser.
2. **MVC as on the class diagram** (`_reference/class-diagram/class-diagram.md`, V4). Views render and pass user actions to their controller. Controllers hold the logic and call models and services. Models hold data and rules and never touch the page or the repository. A view may call `router.go()` and `router.back()` directly for navigation that reads and changes no data. Anything that reads or changes data goes through a controller.
3. **One class per file**, file name = class name, names and members exactly as on the diagram. Every class file starts with:
   `/* ClassName «M|V|C» · diagram V2|V3|V4 · feature: <feature> · status: stub|built|MOCK */`
   Anything not on the diagram starts with `/* Helper, not on class diagram · <what it does> */`.
4. **Folder anatomy.** Inside a feature or plug-in, only these folder names: `models/ schema/ services/ controllers/ views/ data/ tests/`, plus `views/parts/` and the master files shown in `ARCHITECTURE.md`. Put each class where `ARCHITECTURE.md` says.
5. **Imports.** A feature imports `core/`, `shared/`, `design-system/components/index.js`, `design-system/icons/icons.js` and other features' `index.js`. A plug-in may import the same, plus its own files and its master's `core/`, but never another plug-in or its master's files outside `core/`. In `core/`, only `feature-registry.js` imports features. Nothing ever imports `_reference/`.
6. **Data.** Only `LocalRepository` touches data, through one `DataSource`. Every data call is `async` and awaited, even on hardcoded data. Every entity model has a schema file. Seed rows use the schema's field names, string ids and `inDays(n)` for dates. One seed file per collection.
7. **Datapoints.** A new field is one line in the model's schema. If adding a field needs any other change, fix the code that broke this rule.
8. **Mocks.** Fake technology (OCR engine, AI, transcription, AR, headset, notifications) sits behind an adapter with a `Mock...` implementation, and its header says `MOCK`. Mocks behave like the prototype's mocks.
9. **Masters and plug-ins.** `inventory` (kinds), `ocr` (scanners), `recipes` (sources), `cooking` (modes). A new plug-in: copy the master's `_template/`, implement the contract, add one line to the registry. Never put plug-in-specific code in a master's `core/`.
10. **Port, don't reinvent.** Logic, rules, wording and seed data come from `_reference/prototype/prototype-logic.js` and the prototype markup. When the prototype and the diagram disagree, follow the diagram and note the difference in your report.
11. **Styling.** Obey `design-system/CLAUDE.md`. Never write CSS, `<style>` blocks or colour, font, shadow or radius values outside `design-system/`.
12. **Scope.** Do only the phase or task you are asked for (`ARCHITECTURE.md` section 9). If something outside it is broken, list it; don't fix it.
13. **Docs move with code.** Update `CLASS-MAP.md`, `SCREEN-MAP.md` and the feature's `README.md` in the same change as the code.
14. **Read only.** Never edit `_reference/`.
15. **Diagram changes.** Never add, rename or remove a diagram class, attribute or operation that isn't in diagram V4 on your own. If the code needs one, stop and list the change needed, so the team can update the class diagram first.
16. **No diagrams.** Never create or edit UML or design diagrams (use case, architecture, class, sequence) in any form, including Mermaid, PlantUML, draw.io or images. The module does not allow AI-generated diagrams. Tables and text docs such as `CLASS-MAP.md` are fine.
17. **Git.** Follow the workflow in `README.md`. Never commit to `main`. Work on the branch you are given (for example `feature/phase-0-scaffold`), commit in small steps with short messages that say what changed ("Add FoodBatch schema", not "update"), and never push unless asked. Never commit secrets: keys, passwords, tokens, `.env` files.
18. **Don't rewrite `README.md`.** It is the team's. Only add a link to `ARCHITECTURE.md` under "Target Environment" if asked.

## Before you say a task is done

- [ ] `tools/design-check.html` shows 0 problems
- [ ] `tools/test-runner.html` shows every test passing
- [ ] `index.html` opens in Live Server with no console errors
- [ ] On every screen you changed, nothing static overlaps and everything works with a plain tap (`design-system/CLAUDE.md` rules 13 and 14)
- [ ] `CLASS-MAP.md`, `SCREEN-MAP.md` and the feature `README.md` are up to date
- [ ] Your report lists what you built, what is still a stub or mock, every assumption you made, and anything that looked inconsistent
