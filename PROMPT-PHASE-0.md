PHASE 0: SCAFFOLD PANPAN

Start in plan mode. Show me your plan before writing any files. Stop when Phase 0 is done and report back.
Work on the branch feature/phase-0-scaffold (create it from main if it doesn't exist). Commit in small steps as CLAUDE.md rule 17 says. Don't push.

READ FIRST, IN THIS ORDER
1. CLAUDE.md
2. ARCHITECTURE.md
3. design-system/CLAUDE.md, then the rules at the top of design-system/panpan.css
4. _reference/README.md
5. _reference/class-diagram/class-diagram.md (V3, 87 classes)
Skim _reference/prototype/ to see the screens. Nothing is ported from it in this phase except screen names for SCREEN-MAP.md.

GOAL
The full skeleton of the app, exactly as ARCHITECTURE.md describes, with a stub for every class. No feature logic, no components, no seed data, no styling.

TASKS
1. Create every folder in ARCHITECTURE.md section 2, including each master's _template/ and features/_template/.
2. For each of the 87 classes in class-diagram.md, create a stub file in the folder ARCHITECTURE.md gives it:
   - an ES module exporting the class with the diagram's attributes as fields and operations as methods, names exactly as on the diagram
   - every method body: throw new Error('Not built yet: ClassName.methodName')
   - the header comment from CLAUDE.md rule 3
   - entity models (in models/) extend core/base/Model.js and get a schema file built from their diagram attributes, plus ref fields for their relationships (ARCHITECTURE.md section 4)
   - views extend core/base/View.js, controllers extend core/base/Controller.js
   - ScanView is the parent of ReceiptScanView and LabelScanView; HardcodedDataSource implements DataSource
3. Write the framework helpers with minimal working code: core/app.js, feature-registry.js, router.js (go, back, screen stack; transitions come in Phase 1), event-bus.js, dom.js (h and clear), base/Model.js (schema defaults, validate, toJSON, fromJSON), base/View.js, base/Controller.js, data/config.js, data/seed-helpers.js (inDays, newId), util/.
4. Write the four plug-in contracts (with check(plugin)) and registries, with today's plug-ins registered, as ARCHITECTURE.md section 5 describes.
5. Write index.js (routes, collections, public API, empty where nothing is built yet) and a README.md card for every feature and plug-in (ARCHITECTURE.md section 8).
6. Write CLASS-MAP.md (all 87 classes, status stub) and SCREEN-MAP.md (25 prototype screens + 5 intro screens; the intro screens are flagged NO VIEW ON DIAGRAM).
7. Build tools/design-check.html exactly as design-system/CLAUDE.md lists, and tools/test-runner.html, tools/tests.js and tools/assert.js with one passing sample test for core/base/Model.js.
8. index.html loads design-system/panpan.css, design-system/screens.css and core/app.js (type="module"), and shows one empty .pp-screen inside a .pp-phone element. The desktop phone mock-up (outline, shadow, sizes) comes in Phase 1; do not style it now.

DO NOT
- edit anything in design-system/ or _reference/, or rewrite README.md
- create or edit any diagram (CLAUDE.md rule 16)
- commit to main or push
- add, rename or remove any diagram class, attribute or operation (if one seems wrong, list it in your report)
- start Phase 1 work

DONE WHEN
- 87 class files exist, each matching its CLASS-MAP.md row and its diagram entry
- index.html opens with VS Code Live Server and the console shows no errors
- tools/design-check.html shows 0 problems
- tools/test-runner.html shows the sample test passing
- your report lists every assumption you made, and anything in the diagram, the prototype or these docs that looked inconsistent
