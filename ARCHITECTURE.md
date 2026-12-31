# PanPan architecture

Read this before creating, moving or renaming any file. It says where every class lives, how features plug together, how data works and how the app is built in phases. The rules you must follow are in `CLAUDE.md`; this file is the map.

## 1. The big picture

- **MVC, exactly as the class diagram.** The diagram (`_reference/class-diagram/class-diagram.md`, V4) tags every class «M» model, «V» view or «C» controller. «M» covers both entities (data with rules) and services (logic with no data of its own).
- **One class per file**, named exactly as on the diagram: `FoodBatch` lives in `FoodBatch.js`.
- **Feature folders.** Each feature owns its models, views, controllers, services, schemas, seed data and tests. Shared things live in `core/` (framework) and `shared/`. `shared/` holds classes no single feature owns. A class that one feature owns but others use (FoodBatch, Recipe, NutritionProfile) stays in its feature and is exported from that feature's `index.js`.
- **Masters and plug-ins.** Four features hold a shared core that small plug-ins extend:

| Master | Plug-ins are called | Plug-ins today | Add one by |
|---|---|---|---|
| `inventory` | kinds | `food`, `cookware` | copy `inventory/_template/`, fill `kind.js`, add a line to `core/kinds.js` |
| `ocr` | scanners | `receipt`, `nutrition-label` | copy `ocr/_template/`, fill `scanner.js`, add a line to `core/scanners.js` |
| `recipes` | sources | `database`, `ai-generated`, `reel-import`, `public` | copy `recipes/_template/`, fill `source.js`, add a line to `core/sources.js` |
| `cooking` | modes | `phone`, `ar`, `headset` | copy `cooking/_template/`, fill `mode.js`, add a line to `core/modes.js` |

- **Folders follow the team.** Each person's area is a folder, so most work stays inside one person's folders:

| Area | Owner | Folders |
|---|---|---|
| Inventory | Arjan | `features/inventory/`, `shared/catalogue/` |
| OCR | Yaksh | `features/ocr/` |
| Recipes | Aleena | `features/recipes/`, `features/cooking/` |
| Storage and date tracking | Jevon | `core/data/`, `features/expiry/`, `shared/notifications/` |
| UI and PanPan interaction | Zayn | `design-system/`, `core/` (except `core/data/`), `features/home/`, `features/settings/`, `features/intro/` |
| Shared | everyone | `features/shopping/`, `features/macros/`, `shared/user/`, `tools/` |

  These are the README's proposed areas, not strict ownership. A change to someone else's folder goes through a pull request they review.

- **Two data sources.** Only `LocalRepository` touches data, through one `DataSource`. Served by the Flask backend, that is `DatabaseDataSource`: each account's own data, in SQLite. Everywhere else (Live Server, the tests, and Explore without an account on the login screen) it is `HardcodedDataSource`: the demo, seed files in memory. `core/data/config.js` says which.
- **Backend.** `backend/` serves the frontend and a JSON API backed by SQLite: accounts, each account's records, and the foods, recipes and nutrition values everyone shares (section 10).
- **Mocks behind adapters.** Anything not real yet (OCR engine, AI, video transcription, AR tracking, notifications) sits behind an adapter with a `Mock...` implementation, the same way data does.

## 2. File structure

Notation: `models: A, B` means `models/A.js` and `models/B.js`. Every feature and every plug-in folder also has `README.md`. Add `schema/`, `data/` and `tests/` wherever that folder has entity models, seed data or logic to test. Every feature has an `index.js`: its public API, and the only file other features may import.

```
panpan/
├─ index.html                  loads the 2 CSS files and core/start.js (type="module")
├─ CLAUDE.md                   rules (read first, every session)
├─ AGENTS.md                   points other AI tools at CLAUDE.md
├─ ARCHITECTURE.md             this file
├─ CLASS-MAP.md                every diagram class → file → status
├─ SCREEN-MAP.md               every prototype screen → view → feature
├─ _reference/                 READ ONLY. Never imported by the app.
│  ├─ class-diagram/           class-diagram.md (V4 as text)
│  └─ prototype/               the Claude Design prototype (see _reference/README.md)
│
├─ design-system/              LOCKED. The only place the look is defined.
│  ├─ CLAUDE.md                design rules for JavaScript
│  ├─ panpan.css               tokens, shared styles, components (its header is the CSS contract)
│  ├─ screens.css              styles one screen alone uses
│  ├─ assets/                  panpan-logo.png, the favicon and app icons, app.webmanifest (shared/phone/README.md)
│  ├─ components/
│  │  ├─ index.js              exports the PanPan namespace: the only import path for components
│  │  ├─ PrimaryButton.js  TitlePill.js  BackButton.js  Panel.js  EmojiTile.js
│  │  ├─ NameLabel.js  ListRow.js  TextInput.js  RecipeCard.js  Shelf.js
│  │  ├─ Plate.js  Bin.js  PickBar.js  StepTimer.js  Emoji.js
│  │  ├─ behaviours.js         .pp-fit shrinking, tap-away for pop-ups, the cx() / omit() prop helpers
│  │  ├─ tests/components.test.js
│  │  └─ CATALOGUE.md          every component, its options and one usage example
│  ├─ icons/icons.js           the PanPan.Emoji SVG drawings (ported from the prototype's bundle.js), EMOJI, EMOJI_GROUPS
│  └─ specimen.html            renders every component, to compare with the prototype by eye
│
├─ core/                       the framework. No PanPan feature logic in here.
│  ├─ app.js                   boots the app: the notification banner, features, data, data-motion, then the Home screen
│  ├─ start.js                 loads app.js, or says PanPan couldn't open
│  ├─ feature-registry.js      one line per feature; merges every collection (the only core file that imports features)
│  ├─ router.js                screen stack, async go(name, params), back() and backTo(name), card-shuffle transitions
│  ├─ title-home.js            a tap on a screen's title goes Home
│  ├─ browser-back.js          the browser's Back button follows the screen stack
│  ├─ event-bus.js             emit / on / off, events named 'feature:thing-happened'
│  ├─ dom.js                   h(tag, attrs, ...children), svg(...) and clear(el): the only way views build DOM
│  ├─ base/  Model.js  View.js  Controller.js
│  ├─ data/
│  │  ├─ LocalRepository.js    «M» diagram class: the only code that touches data
│  │  ├─ DataSource.js         «M» «interface» diagram class: get / list / save / remove, all async
│  │  ├─ config.js             which DataSource to use: 'database' when the backend serves the app, else 'hardcoded'
│  │  ├─ api.js  record-id.js  one request to the backend; a record's id from its schema
│  │  ├─ seed-helpers.js       inDays(n), newId(prefix)
│  │  └─ sources/              «M» diagram classes: HardcodedDataSource.js, LocalStorageDataSource.js (not built yet)
│  │                           helper: DatabaseDataSource.js
│  └─ util/  dates.js  ids.js
│
├─ backend/                    Flask: frontend hosting, accounts, JSON API, SQLite and tests
│  ├─ app.py  accounts.py  records.py  database.py
│  ├─ seed/                    shared.json, starter.json, mock-test.json, mock-mia.json: written by tools/export-seeds.mjs
│  ├─ README.md
│  └─ tests/test_app.py
├─ requirements.txt            Python backend dependency
├─ deploy/                     publishes main and every branch with the backend from the Raspberry Pi
│  ├─ setup-pi.sh  panpan_deploy.py  Caddyfile
│  ├─ systemd/                 the services and the timer
│  ├─ backup/                  nightly database backups, and copying them to a PC
│  ├─ README.md
│  └─ tests/test_panpan_deploy.py
│
├─ shared/
│  ├─ collections.js the collections shared/ owns ({ model, seed }), merged by core/feature-registry.js
│  ├─ catalogue/     models: FoodFamily, FoodItem
│  │                 services: FoodCatalogue, UnitConversionService, FoodMatchingService (+ food-text.js)
│  │                 data: foodFamilies.seed.js, foodItems.seed.js
│  ├─ user/          models: UserProfile   data: userProfiles.seed.js
│  │                 helpers for logging in: services/account.js, controllers/sign-in.js, views/sign-in-screen.js
│  ├─ phone/         helpers for a real phone: services/install.js, views/install-prompt.js, views/turn-upright.js
│  ├─ errors/        helpers for something that failed: services/error-text.js, views/error-message.js
│  └─ notifications/ services: NotificationService
│                    (+ notifier-contract.js, notifier-config.js, MockNotifier.js; MockNotifier is MOCK)
│                    views: banner.js, message.js (the message after a change, with Undo)
│
├─ features/
│  ├─ _template/                  copy to start a new feature
│  │
│  ├─ inventory/                  MASTER, plug-ins are "kinds"
│  │  ├─ _template/
│  │  ├─ core/   models: InventoryStore, StorageLocation, InventoryTransaction
│  │  │          controllers: InventoryController
│  │  │          data: storageLocations, inventoryStores, inventoryTransactions (.seed.js)
│  │  │          kind-contract.js  kinds.js
│  │  └─ kinds/
│  │     ├─ food/      models: FoodBatch
│  │     │             services: ExpiryEstimationService   (+ food-text.js, food-tiles.js, food-card-data.js, food-form.js, food-changes.js)
│  │     │             views: KitchenView, FoodFormView   (+ views/parts/ for kitchen, cupboard, fridge, tile, food card, picks, dragging, Edit mode, history)
│  │     │             kind.js
│  │     └─ cookware/  models: CookwareItem
│  │                   views: CookwareView
│  │                   kind.js
│  │
│  ├─ ocr/                        MASTER, plug-ins are "scanners"
│  │  ├─ _template/
│  │  ├─ core/   services: OCRService
│  │  │          views: ScanView                 (parent of every scanner's scan view)
│  │  │          engines/engine-contract.js  ocr-config.js  MockEngine.js   (MockEngine is MOCK; a real engine is added beside it)
│  │  │          CameraCapture.js (MOCK stand-in)  motion.js  scanner-contract.js  scanners.js
│  │  │          views/scan-message.js
│  │  └─ scanners/
│  │     ├─ receipt/          models: Receipt, ReceiptLine
│  │     │                    services: ReceiptParser
│  │     │                    controllers: ReceiptController
│  │     │                    views: ReceiptScanView, ReceiptReviewView, ReceiptHistoryView
│  │     │                    data/ (mock-receipts.js, receipts.seed.js, receiptLines.seed.js)  scanner.js
│  │     └─ nutrition-label/  services: NutritionLabelParser
│  │                          controllers: LabelScanController
│  │                          views: LabelScanView, LabelReviewView
│  │                          scanner.js
│  │
│  ├─ recipes/                    MASTER, plug-ins are "sources"
│  │  ├─ _template/
│  │  ├─ core/   models: Recipe, RecipeIngredient, RecipeStep, RecipeMatch,
│  │  │                  IngredientAvailability, RecipeFilter
│  │  │          services: RecipeRankingService, AIRecipeService   (AIRecipeService asks the backend)
│  │  │          controllers: RecipeController
│  │  │          views: RecipeSuggestionView, RecipeDetailView
│  │  │          source-contract.js  sources.js
│  │  └─ sources/
│  │     ├─ database/      services: RecipeDatabase   (recipe-config.js names its source)
│  │     │                 source.js
│  │     ├─ ai-generated/  source.js   (uses AIRecipeService)
│  │     ├─ public/        services: PublicRecipes (other people's, from the backend)   source.js
│  │     └─ reel-import/   models: ReelImport, VideoEvidence
│  │                       services: TranscriptionService   (asks the backend)
│  │                       controllers: ReelImportController
│  │                       views: ReelImportView
│  │                       source.js
│  │
│  ├─ cooking/                    MASTER, plug-ins are "modes"
│  │  ├─ _template/
│  │  ├─ core/   models: CookingSession, CookingTimer
│  │  │          controllers: CookingController
│  │  │          views: CookModeView
│  │  │          mode-contract.js  modes.js
│  │  └─ modes/
│  │     ├─ phone/    views: CookingView
│  │     │            mode.js
│  │     ├─ ar/       models: ARSession, ARQuantityEstimate
│  │     │            services: ARTrackingService, ARQuantityService   (MOCK)
│  │     │            controllers: ARController
│  │     │            views: ARCookingView, ARMeasureView
│  │     │            mode.js
│  │     └─ headset/  models: HeadsetConnection
│  │                  services: HeadsetSyncService   (MOCK)
│  │                  views: HeadsetPanelView
│  │                  mode.js
│  │
│  ├─ shopping/   models: ShoppingList, ShoppingListEntry, ReplenishmentSuggestion
│  │              controllers: ShoppingListController
│  │              views: ShoppingListView   (+ parts/)
│  │              services (helpers): current-list, entries, suggestions, list-listener, list-undo
│  ├─ expiry/     models: ExpiryAlert
│  │              controllers: ExpiryController
│  │              views: ExpiryAlertView   (+ parts/)
│  │              services (helpers): expiry-session, alert-text
│  ├─ macros/     models: MacroValues, MacroGoal, MealLogEntry, NutritionLog,
│  │                      DailyMacroSummary, NutritionProfile, MacroEstimate
│  │              services: NutritionService, NutritionDatabase
│  │                        (+ nutrition-config.js, nutrition-source-contract.js, UsdaNutritionSource.js, SampleNutritionSource.js)
│  │                        and helpers for the log, its texts, portions, own numbers and the plate (see its README)
│  │              data: usda-foods.js, nutrition-usda.js, nutrition-sample.js, macroGoals, nutritionLogs, mealLogEntries (.seed.js)
│  │              controllers: MacroController
│  │              views: MacroDashboardView, MealLogView, MacroGoalView   (+ parts/)
│  ├─ home/       controllers: HomeController
│  │              views: HomeView
│  ├─ settings/   controllers: SettingsController
│  │              views: SettingsView
│  │              data: mocks.js (what Settings lists as mocked)
│  └─ intro/      controllers: IntroController
│                 views: IntroView
│
└─ tools/
   ├─ design-check.html        lists every break of the design rules; must show 0 problems
   ├─ design-check.js          the rules it runs (also runnable in Node), with design-check.test.js
   ├─ transition-check.html    two test screens to watch the card shuffle, with a reduced motion switch
   ├─ test-runner.html         runs every test listed in tools/tests.js
   ├─ tests.js                 one line per test file
   ├─ assert.js                tiny assert helpers for tests
   ├─ import-usda.mjs          writes features/macros/data/nutrition-usda.js from USDA's download
   └─ export-seeds.mjs         writes backend/seed/ from the seed files (seed-files.js; seed-files.test.js checks it was run)
```

That is 93 diagram classes: 4 in `core/data`, 7 in `shared`, 82 in `features`. Everything else is a helper and says so in its header.

## 3. How the parts talk

```
View  ──user action──>  Controller  ──calls──>  Models and services
  ^                         │                         │
  └──── show...(data) ──────┘                  LocalRepository ──> DataSource
```

- **Views** build DOM and nothing else. They render with `h()` from `core/dom.js` and `PanPan.*` components. The diagram's `show...()` methods are the view's public methods. Click handlers call the view's controller. Views never call models, services or the repository.
- **Controllers** hold the screen logic. They call models and services, save through `LocalRepository`, then call `view.show...()`. A controller may call another feature's controller through that feature's `index.js`, as the diagram's controller-to-controller lines show.
- **Models** hold data and rules (`FoodBatch.daysUntilExpiry()`). They never touch the page or the repository.
- **Services** are logic with no state of their own (`UnitConversionService`, `RecipeRankingService`).
- **Events.** When data changes, the controller emits on `core/event-bus.js` (`'inventory:changed'`), so other open views can refresh. Events never carry DOM.
- **Following other features' events.** A feature that must hear events with none of its screens open exports `start()` from its `index.js`. `core/app.js` calls it once for every feature that has one, after the seeds load (the shopping list follows the kitchen and Confirm shop this way). It isn't started by importing the file, so tests decide when it listens.
- **Motion.** Settings' Animations is `UserProfile.reducedMotion`. `core/app.js` sets `data-motion="reduced"` on `.pp-phone` from it at the start and on `settings:changed`; the router, the CSS and every motion helper follow that.
- **Routing.** Each feature's `index.js` exports `routes`: `[{ name: 'kitchen', view: KitchenView, controller: InventoryController }]`. Route names are the prototype's screen keys (SCREEN-MAP.md). `router.go('kitchen', params)` and `router.back()` are async and move between screens with the card-shuffle transition from the prototype (the `.is-card-*` classes in `panpan.css` section 8). `go()` awaits the controller's `enter(params)` before the shuffle starts. Taps are ignored while a screen changes, and there is no shuffle when motion is reduced. A route with `transition: 'none'` skips it (the kitchen to fridge zoom). Two more route options and one hook:
  - `params` are given to every visit, under the ones passed to `go()`. The `kitchen`, `fridge` and `cupboard` routes share KitchenView and InventoryController, each with its own `{ place }`.
  - `keepBelow: true` leaves the screen below in the page, behind this one and `inert`. The fridge and cupboard are see-through, so the kitchen shows behind them. The router takes it away again as soon as the screen on top doesn't keep it.
  - After `back()`, the router calls `resume()` on the controller of the screen that is on top again, so it can show what changed.
  - `backTo(name)` closes every screen above that one with one shuffle (Meal done goes straight Home). `backWhenIdle()` goes back as soon as no change is running; a controller whose `enter()` finds nothing to show calls it, without awaiting it.
  - `go(name, params, { replace, above, below })`: `above: 'home'` closes every screen over that one and puts the new one right on it (Meal done opens My Macros this way, so Back lands on Home). `replace: true` takes the current screen off the stack, so Back doesn't return to it (the router closes it after the shuffle; a scan screen stops its camera there). `below: [{ name, params }]` puts screens under the new one, bottom first, each entered as usual. One shuffle runs. A receipt scan uses both: `[home, scan-receipt]` becomes `[home, receipts, receipt]`, so Back from the new receipt lands on Old receipts (which gets `resume()`), and Back again on Home.
  - `index.html?start=<route>` opens that route on top of Home at start-up (the prototype's `startScreen`), for screens nothing opens yet. The router takes only its own screens (`.pp-door`) off the phone, so the notification banner, which is also in `.pp-phone`, stays while screens change. The other query parameters go to the screen as its params (`?start=scan-label&mode=food`).
- **Navigation alone.** A view may call `router.go()` and `router.back()` itself when the step reads and changes no data (CLAUDE.md rule 2).

### Imports (enforced by tools/design-check.html)

| From | May import |
|---|---|
| a feature | its own files, `core/`, `shared/`, `design-system/components/index.js`, `design-system/icons/icons.js`, and other features' `index.js` only |
| a plug-in | the same, plus its own files and its master's `core/`; never another plug-in or its master's files outside `core/` |
| `core/` | `core/` and `shared/`; only `core/feature-registry.js` imports features |
| `design-system/` | `core/dom.js` only (its tests also use `tools/assert.js`) |
| nothing | `_reference/` |

## 4. Data

### Schemas: every entity model has one

An entity model (anything under `models/`) extends `core/base/Model.js` and has a schema in `schema/<kebab-name>.schema.js`. The schema is the single list of its fields: the model, validation, seed loading and any future database table all read it.

```js
// features/inventory/kinds/food/schema/food-batch.schema.js
export const FoodBatchSchema = {
  batchId:        { type: 'id' },
  itemId:         { type: 'ref', to: 'FoodItem', required: true, fromRelationship: true },
  locationId:     { type: 'ref', to: 'StorageLocation', required: true, fromRelationship: true },
  inventoryId:    { type: 'ref', to: 'InventoryStore', required: true, fromRelationship: true },
  amount:         { type: 'number', min: 0, required: true },
  purchaseDate:   { type: 'date' },
  bestBeforeDate: { type: 'date' },
  opened:         { type: 'bool', default: false },
  entrySource:    { type: 'enum', values: ['receipt', 'manual', 'cooked'], default: 'manual' },
  // NEW DATAPOINT: add one line here.
};
```

```js
// features/inventory/kinds/food/models/FoodBatch.js
import { Model } from '../../../../../core/base/Model.js';
import { FoodBatchSchema } from '../schema/food-batch.schema.js';
export class FoodBatch extends Model {
  static schema = FoodBatchSchema;
  static collection = 'foodBatches';
  daysUntilExpiry(today) { /* rule */ }
}
```

- **Types:** `id`, `text`, `int`, `number`, `bool`, `date`, `datetime`, `enum` (with `values`), `ref` (with `to`), `list` (with `of`), `map`, `object`.
- **From the diagram:** `String` is `text` (or `id` for the class's own id, `ref` for another class's id), `int` is `int`, `float` is `number`, `bool` is `bool`, `Date` is `date`, `DateTime` is `datetime`, `List<X>` is `list`, `Map` is `map`.
- **Relationships become fields.** The diagram shows links as lines, not attributes. A model on the "many" side of a link stores the other side's id as a `ref` with `fromRelationship: true` (FoodBatch gets `itemId` and `locationId`).
- **Options:** `required`, `default`, `min`, `max`, `values`, `to`, `of`, and `card: true` to show the field on the food card or detail panel.

### Value objects

Six models have no id and never get a collection or a seed file. MacroValues, IngredientAvailability and VideoEvidence are stored inside the model that owns them (composition on the diagram), as `object` or `list` fields. MacroEstimate and DailyMacroSummary are calculated when needed and never saved. RecipeFilter is screen state.

### Adding a datapoint

1. Add one line to the schema.
2. Optionally add values in the seed file. Rows without it get the `default`.
3. Set `card: true` if it should be shown on screen.

Nothing else changes. If something else would need to change, the model or view is breaking the rules.

### Seeds and collections

- One collection per entity model, named after it in camelCase plural: `FoodBatch` → `foodBatches`.
- One seed file per collection: `data/<collection>.seed.js` exporting `default [ ...rows ]`. A collection that starts empty (the `mealPrep…` ones) has no `seed` in its entry.
- Rows are plain objects with exactly the schema's field names, string ids (`'batch-001'`) and relative dates (`inDays(3)`, `inDays(-1)` for expired), so the demo never goes stale. A date with a time is `${inDays(-1)}T08:10:00`; in `backend/seed/` it reads `inDays(-1)T08:10:00`.
- Each feature's `index.js` exports its collections with their model and seed file: `collections: { foodBatches: { model: FoodBatch, seed: () => import('./kinds/food/data/foodBatches.seed.js') } }`. `shared/collections.js` does the same for `shared/` (`userProfiles`). `core/feature-registry.js` merges them all into one `collections` and refuses a name registered twice.
- The model says which field is the id (the schema field with type `id`), so `HardcodedDataSource` can store and find records, and `LocalRepository` knows which model to build for each collection without importing any feature.
- Seed content is ported from the prototype: `FAM`, `IT`, `SEED`, `RECIPE_DATA`, `RECIPE_INFO`, `MACRO_100`, `GOALS`, `seedLog`, `CUP_SHELVES`, `SHELF_LABELS`, `FRIDGE_SPOTS` in `_reference/prototype/prototype-logic.js`.

### The data layer

- `DataSource` contract: `get(collection, id)`, `list(collection)`, `save(collection, record)`, `remove(collection, id)`. Every method is `async`.
- `LocalRepository` keeps the diagram's methods (`loadInventory()`, `saveShoppingList()` ...) and implements them on top of its one `DataSource`: records come out as models (`Model.fromJSON`) and models go in as records (`toJSON`, after `validate()`). The app shares one instance, `repository`, exported from `LocalRepository.js`; `core/app.js` loads its seeds before Home opens. It hands its source everything one save changes at the same time, so `DatabaseDataSource` can send it as one request (`POST /api/data/changes`) that is saved whole or not at all.
- `HardcodedDataSource` holds the seeds in memory and copies records in and out, so nothing outside can change what it stores. Like the prototype, data resets on reload.
- `DatabaseDataSource` (a helper) loads the logged-in account's records once, answers reads from memory, and sends each changed record to the backend before keeping it. A save that fails throws and emits `data:not-saved` (the "Not saved" banner) or `data:logged-out` (back to the login screen).
- Later: `LocalStorageDataSource` (a stub today). A source is a file in `core/data/sources/`, a line in `SOURCES` in `LocalRepository.js` and its name in `config.js`.

- `LocalRepository` also loads the catalogue and the places: `loadCatalogue()` gives a FoodCatalogue with every family and its items, `loadStorageLocations()` the places in display order, and `saveStorageLocation(location)` keeps a renamed shelf. `loadInventory()` fills the store with its batches (used-up ones too), transactions, cookware and the catalogue. `saveInventory(store)` checks everything before it saves anything, and removes the batches and cookware that left the store.

### Nutrition data

Nutrition values come through a seam like the data layer's, inside `features/macros/`. They are USDA FoodData Central's, with PanPan's own estimate for the 12 foods USDA has no fair match for.

- `NutritionDatabase.lookup(item)` asks the one source named in `services/nutrition-config.js` (`database` when the backend serves the app, else `usda`) and returns a NutritionProfile, or null.
- A source follows `services/nutrition-source-contract.js`: `sourceName`, `lookup(item)`, `isAvailable()`. `UsdaNutritionSource` reads `data/nutrition-usda.js`, then the estimates in `data/nutrition-sample.js`, by the item's `profileId`. The backend's values are the same ones, through `backend/seed/shared.json`.
- `data/nutrition-usda.js` is generated: `tools/import-usda.mjs` writes it from USDA's download and `data/usda-foods.js`. Never edit it by hand (`features/macros/README.md` says how to run it).
- Another source (CoFID, Open Food Facts) is a new file beside it, one line in `SOURCES` in `NutritionDatabase.js`, and its name in the config.
- Other features use `NutritionService` from the macros `index.js`. `forFood(item, grams)` gives an incomplete estimate, never a zero, when the food or the amount is unknown.
- A food's own numbers (Food macros) come before the source's, everywhere, until the app reloads: V4's LocalRepository has no operation to save them.

### Recipe database

Recipes come through a seam like the nutrition one, inside `features/recipes/sources/database/`. They are sample data, not a mock.

- `RecipeDatabase` asks the one source named in `services/recipe-config.js` (`database` when the backend serves the app, else `sample`) and gives Recipe models with their ingredients and steps.
- A source follows `services/recipe-source-contract.js`: `sourceName`, and async `getAllRecipes()`, `getRecipe(recipeId)` and `isAvailable()`. It gives plain rows that use the app's own food and cookware ids.
- A real source is a new file beside `SampleRecipeSource.js`, one line in `SOURCES` in `RecipeDatabase.js`, and its name in the config.
- This is not the plug-in contract (`core/source-contract.js`), which is for where recipes come from: the database, AI or reels.
- `LocalRepository` keeps saved recipes, each a full copy, and the ones a person makes themselves (`isMine`), with `loadSavedRecipes()` and `saveRecipe(recipe)`. `isPublic` ones reach other people through the backend and the `public` source (`features/recipes/README.md`). When no source can be reached, Recipe ideas ranks those. `?recipes=offline` shows it.

### Recipe ranking

`RecipeRankingService` scores every recipe against the whole kitchen and puts the highest first. It loads and saves nothing.

- The score is 10 for each ingredient that is picked, plus 2 for each that would use food going off, plus 10 × the share of its ingredients there is enough of, minus 15 for each piece of cookware you don't own.
- `poolFor(store, ingredient)`, from the inventory `index.js`, is the one rule for which batches an ingredient can use. The ranking, the Recipe page and `consumeForRecipe` all ask it, so what the page promises is what cooking takes.
- The recipes README has the details and a worked example.

### Cooking sessions and timers

- `features/cooking/core/services/cooking-session.js` holds the one cooking session for every CookingController, and ticks twice a second while a timer runs. Timers go on when their screen closes. Nothing is stored: a reload ends the session.
- A CookingTimer keeps the moment it ends, not a count, so it is right after the phone was asleep.
- Each change and each tick emits `cooking:timer-changed` `{ timerId, status, remainingSeconds }`. When a timer ends, `NotificationService.sendTimerAlert` is called whichever screen is open.

### OCR engine

Reading a picture goes through a seam like the nutrition one, inside `features/ocr/core/engines/`. The engine only turns an image into text; parsing and matching stay in the scanners.

- `OCRService` reads through the one engine named in `ocr-config.js` (`OCR_ENGINE = 'mock'`). `engineName` is the engine's `name`; `isReadable(quality)` is `quality >= MIN_READABLE_QUALITY` (0.5).
- An engine follows `engine-contract.js`: `name`, `async readText(imagePath) → String` (plain text, one printed line per line, reading order) and `async imageQuality(imagePath) → 0..1`. `check(engine)` throws if one is missing.
- A real engine is a new file beside `MockEngine.js`, one line in `ENGINES` in `ocr-config.js`, and `OCR_ENGINE` changed. Nothing in the scanners changes.
- `MockEngine` (MOCK) reads the path `mock:<kind>/<rest>` that `CameraCapture` made and plays back that scanner's `mockSamples()`. `mock:blurry` scores 0.2, any other path 0.9. For receipts the lines to print come from `linesToPrint` in `scanners/receipt/data/mock-receipts.js`, which `scanners/receipt/data/list-lines.js` fills with the shopping list. It is read through LocalRepository on every reading, so OCR imports nothing from shopping and never prints an old list.
- Confidence comes from matching, not from the engine: `FoodMatchingService` scores each line 0 to 1, and a line under 0.75 is unsure (amber).
- The mock can be steered from the page address: `?camera=denied`, `?scan=blurry`, `?scan=nofood`.
- A scanner with more than one picture kind gets the kind as `text(rest, kind)`. The label scanner uses it: `mock:label/<itemId>` prints that food's label, `mock:food/<n>` plays four packaged foods in turn.

### Notifications

Alerts go through a seam like the OCR engine's, in `shared/notifications/` (its README has the details).

- `NotificationService` checks the user's settings and sends through the one engine named in `notifier-config.js` (`NOTIFIER = 'mock'`). It is a model, so the controller that makes it hands it the profile: `new NotificationService({ profile })`.
- An engine follows `notifier-contract.js`: `name`, `async notify({ kind, icon, title, text }) → bool` and `async pair(deviceType, deviceId) → bool`. A real engine is a new file beside `MockNotifier.js`, one line in `ENGINES`, and `NOTIFIER` changed.
- `MockNotifier` (MOCK) emits `notification:shown` with plain strings. The banner (`views/banner.js`), which `core/app.js` mounts once on the phone, draws it over any screen for 4 seconds. `?notify=fail` makes every notification fail.
- `ExpiryController.checkInventory` sends the use-soon alert, and Home asks for it as it opens. If it can't be delivered, Home's chip still shows the food.
- `CookingController` sends the timer alert when a cooking timer ends. The user started that timer, so it is sent even when notifications are switched off in Settings.

### Receipts into the kitchen

`ReceiptController.confirmReceipt` is the one place a scan reaches the inventory: each confirmed food line goes through `InventoryController.addItem` (imported from `features/inventory/index.js`), in the item's usual place on its proposed date. The proposals are `FoodBatch`es that are never saved (`prop-<lineId>`), held by the controller until Confirm shop. It then emits `ocr:receipt-confirmed` `{ receiptId, batchCount }`; the label scanner emits `ocr:label-read` (see `features/ocr/README.md`). Both carry ids and numbers only.

## 5. Plug-in contracts

Each master's `*-contract.js` documents the shape (JSDoc) and exports a `check(plugin)` that throws if a field is missing. Each registry imports its plug-ins and checks them at start-up.

```js
// features/ocr/scanners/receipt/scanner.js
export default {
  id: 'receipt',
  icon: 'receipt',                     // a PanPan.Emoji name
  route: 'scan-receipt',
  scanView: ReceiptScanView,           // extends ocr/core/views/ScanView
  reviewView: ReceiptReviewView,
  controller: ReceiptController,
  parse: (rawText) => new ReceiptParser().parse(rawText),   // OCR text → structured result
  mockSamples: async () => ({ kinds: ['receipt'], text: (rest) => '...' }),   // what MockEngine prints for 'mock:receipt/<rest>'
};
```

| Contract | Required fields |
|---|---|
| kind | `id`, `icon`, `model`, `schema`, `collection`, `views`, `routes`; optional `collections` (`{ name: { model, seed } }`), which the inventory `index.js` adds to the master's |
| scanner | `id`, `icon`, `route`, `scanView`, `reviewView`, `controller`, `parse`, `mockSamples` |
| source | `id`, `icon`, `isAvailable()`, `listRecipes(filter)`, `getRecipe(id)` (the last three async) |
| mode | `id`, `icon`, `route`, `start(session)`, `stop()`, `fallback` (the mode to use if this one fails) |

## 6. Views and the design system

- Views use only `PanPan.*` components (`design-system/components/index.js`) and plain elements, which `panpan.css` styles by default (`<button>`, `<section>`, `<h2>`, `<p>`...).
- The components are plain-JS versions of the prototype's React components in `_reference/prototype/ds/bundle.js`. They keep the same names (`PanPan.PrimaryButton`), the same markup and the same class names, so `panpan.css` styles them unchanged. Each is a function `(props) → HTMLElement`.
- Screen structure is the one in the header of `panpan.css` ("A NEW SCREEN"): `.pp-screen` > `.pp-screen-head` + `.pp-screen-body`.
- All design rules: `design-system/CLAUDE.md` and the top of `design-system/panpan.css`.

## 7. Tests

- Logic is tested in the browser, with no installs: tests sit in a `tests/` folder beside the code, `<Name>.test.js`, and each is listed in `tools/tests.js`.
- A test file exports named functions; `tools/test-runner.html` runs them and shows pass or fail. Use the tiny `assert` helpers in `tools/assert.js`.
- Test every rule ported from the prototype: unit conversion, soonest-to-expire first, partial use in halves, serving scaling, "only enough for N", recipe scoring, undo.

## 8. Docs Claude Code keeps up to date

- **CLASS-MAP.md:** a table of all 93 classes: class, stereotype, file path, diagram version (V2, V3 or V4), status (`stub`, `built`, `mock`). Then a table of helpers.
- **SCREEN-MAP.md:** every prototype screen (25 in `PanPan Prototype.dc.html`, 5 in `Intro.dc.html`): screen label, prototype key, view class, feature, phase. A screen with no view is flagged `NO VIEW ON DIAGRAM`.
- **Feature README.md cards:** Purpose · Screens · Diagram classes · Public API (what `index.js` exports) · Collections owned · Events emitted and listened to · Mocks · How to add a datapoint · How to add a plug-in (masters only) · Status.

## 9. Build phases

Do only the phase you are asked for. Each phase ends with design-check at 0 problems, all tests passing and no console errors.

| Phase | Scope |
|---|---|
| 0 | Scaffold: folders, 87 class stubs, schemas, core framework, contracts, registries, docs, tools. No feature logic. |
| 1 | Core and design system: router and transitions, data layer, Model base; port the 15 components and the icons to plain JS; `specimen.html` matching the prototype; Home screen and navigation. |
| 2 | Catalogue and inventory: food kind (kitchen, cupboard, fridge, food card, bin and plate, history and undo, add or edit food) and cookware kind (My Inventory). |
| 3 | OCR: OCRService with MockEngine, ScanView; receipt scanner (scan, review, confirm into inventory, old receipts); nutrition label scanner. |
| 4 | Shopping (Shopping Day, My List), expiry (Use soon, alerts with mock notifications), settings, HomeController and Home's first summary. |
| 5 | Recipes (ideas, recipe page with scaling and cookware, saved) and cooking in phone mode, with the How to cook screen. |
| 6 | Macros (My Macros, food macros, meal done, goals) and label scan logging. |
| 7 | Reel import, AI recipes, AR and headset modes, all as mocks. Then Intro (first-run setup), after the features it sets up. |

## 10. Flask backend

- Run instructions, the tables and the API are in `backend/README.md`. Logging in is in `shared/user/README.md`.
- Flask serves `/` from `index.html`, changing its `<meta name="panpan-data">` to `database`, and serves the frontend asset directories. PanPan's JavaScript router continues to handle screens.
- Records are stored as JSON under their account, collection and id, so a new datapoint needs no backend change. A new collection needs none either.
- `core/data/` and the recipe and nutrition sources call the API through `core/data/api.js`. Nothing else does, except `shared/user/services/account.js`.
- `deploy/` publishes `main` at `panpanapp.co.uk` and every other branch that has `backend/app.py` at `<branch>.panpanapp.co.uk`, from a Raspberry Pi through a Cloudflare tunnel (`deploy/README.md`).
- The Flask development server is for local/LAN testing only.
