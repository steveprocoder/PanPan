PHASE 2: CATALOGUE AND INVENTORY

Start in plan mode. Show me your plan before writing any files.
This phase has two parts. Build Part A, stop and report. Start Part B only when I say "Part B".
Work on the branch feature/phase-2-inventory (create it from feature/phase-1-core). Commit in small steps as CLAUDE.md rule 17 says, starting with this file as PROMPT-PHASE-2.md. Don't push.

READ FIRST, IN THIS ORDER
1. CLAUDE.md (it imports design-system/CLAUDE.md)
2. ARCHITECTURE.md, sections 2 to 5 and 9
3. The rules at the top of design-system/panpan.css and design-system/screens.css
4. design-system/components/CATALOGUE.md
5. CLASS-MAP.md and SCREEN-MAP.md
6. _reference/class-diagram/class-diagram.md, which is now V4 (I have put the V4 text in place; see Part A task 0). Read its top, "What changed from V3", and these entries:
   - FoodFamily, FoodItem, FoodCatalogue, UnitConversionService
   - StorageLocation, FoodBatch, InventoryStore, InventoryTransaction, CookwareItem, ExpiryEstimationService
   - MacroValues, NutritionProfile, MacroEstimate, NutritionService, NutritionDatabase
   - LocalRepository, InventoryController, KitchenView, FoodFormView (renamed from InventoryView), CookwareView
7. What Phase 1 built: core/router.js, core/event-bus.js, core/base/, core/data/
Then read the parts of _reference/prototype/ you port:
- prototype-logic.js:
  - food data and rules, lines 37 to 230: lev, suggestFoods, FOOD_TYPE, FRIDGE_SPOT, useByText, TYPE_DAYS, FAM, the one-item families, autoSpot, fams(), tilesOf, famsOf, takeG, halves, fmtAmt, SEED
  - nutrition, lines 281 to 334: MACRO_100, MACRO_TYPE, roughMacro, amtText, prepFam, SEED_PREP
  - lines 371 to 373: OPEN_DAYS, spotLabel, shortDay
  - spend, undo and cookware: lines 550 to 575
  - the kitchen, fridge and cupboard: lines 612 to 727, 953 to 982, and renderVals() from line 1041 (k, f, cb, pb, info, hx, inv at 1180, fe at 1590, the bin, plate and ghost)
- PanPan Prototype.dc.html: My Kitchen (line 47), Fridge (174), Cupboard (233), My Inventory (514), Add or edit food (929)

GOAL
- Part A: the food catalogue, the inventory data and rules, the nutrition seam, and My Kitchen, Fridge and Cupboard showing the seeded stock, with the food card and picking food to cook.
- Part B: everything that changes stock: bin and plate, history and undo, Add or edit food, Edit mode in the fridge and cupboard, and My Inventory (cookware).
- At the end, Home's My Kitchen and My Inventory buttons open working screens on hardcoded data that behave as the prototype does.

DECISIONS ALREADY MADE (follow them; don't ask again)
0. Class diagram V4 is the single source of truth (see the top of class-diagram.md). Items 1, 6, 7, 11, 12 and 13 below are on V4 and marked `← V4` there; build them as V4 gives them.
1. Catalogue loading (V4). LocalRepository gets:
   - loadCatalogue() → FoodCatalogue holding every FoodFamily with its FoodItems
   - loadStorageLocations() → List<StorageLocation>
   - saveStorageLocation(StorageLocation location) → bool (for renaming a shelf)
2. Families made from icons. The prototype's fams() turns every Fridge and Cupboard icon that has no family into a one-item family. Port these as fixed seed rows using the same rules (FOOD_TYPE, TYPE_DAYS, autoSpot, SKIP_AUTO), so the catalogue doesn't depend on icons.js while the app runs.
3. Ids are readable strings: `fam-chicken`, `item-chicken-breast`, `item-milk` (a one-item family), `loc-f2`, `inv-1`, `batch-001`, `cw-oven`. New ones come from newId().
4. Places. Each prototype spot is a StorageLocation:
   - The spots are shelf1 to shelf6, counter, open1, open2, door, f1 to f4, drawer and freezer.
   - locationName is the prototype's label (SHELF_LABELS, FRIDGE_SPOT, OPEN_LABELS, "Fruit bowl").
   - locationType is 'cupboard', 'fridge' or 'freezer'. The counter and open shelves are 'cupboard', as locOf() treats them.
   - displayOrder follows the prototype.
   - The Fridge screen shows the fridge and freezer places. The Cupboard screen shows the six shelves. The kitchen shows the fruit bowl, the open shelves and a preview of shelves 1 and 2.
   - Shelf capacities (CAPS, PREVIEW) are layout constants in the view, not StorageLocation fields.
5. Used-up batches stay at amount 0 rather than being deleted, so undo can restore them.
   - getActiveBatches() and every screen skip them.
   - A family whose batches are all at 0 has run out.
   - Seed honey and lemon as used-up batches, to match the prototype's runOut.
6. Undo.
   - InventoryTransaction has `before` (V4, a Map): its schema line is `before: { type: 'object' }`, holding the batch as it was (amount, bestBeforeDate, opened, locationId).
   - transactionType is 'bin', 'plate', 'used', 'add' or 'edit'.
   - undo(transactionId) puts the batch back as it was, or takes out a batch that was added. It then marks the transaction reversed through reverse() and saves.
   - The history shows the latest 20, as the prototype does.
   - Moving food between shelves isn't in the prototype's history, so keep it out. Say in your plan which controller method moves food.
7. Bin and plate.
   - Bin: the most urgent batch of the tile goes, through InventoryController.removeBatch (transaction 'bin').
   - Plate: one portion is eaten. That is 1 unit or 100 g (meal prep: 1 portion), never more than is left. Units are taken in halves, as takeG() does.
   - The plate calls InventoryController.eatPortion(String batchId) → bool (V4). KitchenView no longer links to MacroController in V4.
   - Logging the macros waits for Phase 6: the plate emits the event below and does nothing more.
8. Events, on core/event-bus.js. Payloads carry ids and numbers only, never models or DOM:
   - `inventory:changed` { reason }, after every saved change
   - `inventory:food-eaten` { itemId, grams, transactionId }, which Phase 6 will log as macros
   - `inventory:ran-out` { familyId, transactionId }, when the last of a family is used; Phase 4 will add it to the shopping list
   - `inventory:undone` { transactionId, transactionType }, so Phases 4 and 6 can reverse their side
   - `inventory:picks-changed` { familyIds }
   List them with their payloads in the inventory README.
9. Router additions. Small changes to core/router.js and core/base/Controller.js, each with a test, and ARCHITECTURE.md section 3 updated:
   - A route may set `params`, merged under the params passed to go(). This lets kitchen, fridge and cupboard share KitchenView and InventoryController, each with its own place.
   - After back(), the router calls `controller.resume?.()` on the screen that is on top again. Add an empty resume() to core/base/Controller.js.
   - In the prototype, the fridge and cupboard sit over the kitchen. The kitchen stays zoomed in behind their see-through milk background and zooms back out when you return. Plan how to keep this with the router (for example, a route option that leaves the screen below in the page), and test it.
   - Every open screen listens for `inventory:changed` and `inventory:picks-changed`, refreshes itself, and stops listening in destroy().
10. Picks.
   - The kitchen, fridge and cupboard share one set of picks for cooking, shown through KitchenView.pickedFamilyIds.
   - The picks last for the session only and are not saved. They live in one place the three screens share; say where in your plan.
   - The pick bar's Cook button logs console.info('Not built yet: cook') until Phase 5 builds What Do I Cook?, which will read the picks.
11. Nutrition seam. This is sample data, not a mock. Everything below stays inside features/macros/ and keeps to rule 4's folder names.
   - NutritionDatabase.lookup(item) asks a nutrition source chosen by one switch line, `services/nutrition-config.js`: NUTRITION_SOURCE = 'sample', in the same way as core/data/config.js.
   - Add a source contract (lookup(item) → a NutritionProfile record or null, isAvailable(), sourceName) and SampleNutritionSource, both as helpers.
   - `data/nutrition-sample.js` holds the per 100 g values for every seeded FoodItem. Work them out once using the prototype's order: MACRO_100 for the item, then for the family, then MACRO_TYPE by food type, then [100, 3, 15, 3]. Meal prep: per 100 g from its macros per portion and its grams.
   - A real source (CoFID or Open Food Facts) can later be added as a new file beside the sample one, plus one change to the switch line.
   - Profiles come from the source, not from LocalRepository, and nutritionProfiles gets no seed file.
   - Build MacroValues, NutritionProfile.forGrams, MacroEstimate and NutritionService.forFood(item, grams). The rest of macros waits for Phase 6.
   - InventoryController gets the food card's macros from NutritionService.forFood, imported through the macros feature's index.js (V4: InventoryController - - > NutritionService).
12. Opened food (V4). adjustForOpened(Date date, String foodType): the prototype's rule, OPEN_DAYS by type, otherwise 5 days. InventoryController uses ExpiryEstimationService for it (V4).
13. Adding food (V4). addItem(String itemId, float amount, Date bestBefore, String locationId, bool opened) → bool.
14. Preferences come from the seed profile 'user-1', through LocalRepository.loadUserProfile:
   - foodCardsEnabled off hides the food card.
   - undoPromptEnabled off hides the undo pop-up.
   - macroTrackingEnabled off hides the macros on the food card and the Macros button in Add or edit food.
   Settings (Phase 4) will change them.
15. The food card is used again later (Shopping, What Do I Cook?, Recipe, Use soon). Build it once in kinds/food/views/parts/ and export it from features/inventory/index.js.
16. The diagram puts InventoryStore and InventoryController in the inventory master, so they may know about food and cookware. Keep everything else kind-specific inside its kind. The master's index.js gathers each kind's collections (rule 9). If adding `seed` to the kind contract helps, add it and update the contract's test.
17. Seeds use the schema field names and inDays(n), with one file per collection:
   - foodFamilies and foodItems in shared/catalogue/data/, registered in shared/collections.js
   - storageLocations, inventoryStores and inventoryTransactions (empty) in features/inventory/core/data/
   - foodBatches (SEED plus the two meal prep tubs) in kinds/food/data/
   - cookwareItems in kinds/cookware/data/

TASKS, PART A
0. Adopt class diagram V4. I have already replaced _reference/class-diagram/class-diagram.md with V4; it shows as an uncommitted change, so commit it first on the new branch ("Adopt class diagram V4"). This is the one change to _reference/ this phase may make, together with updating the V3 wording in _reference/README.md. Then, in small commits:
   - Rename InventoryView to FoodFormView: file, class, header, food kind.js, every import and doc.
   - Add stubs, exactly as Phase 0 did (header, diagram members, "Not built yet" bodies, README cards, CLASS-MAP rows), for the six new V4 classes:
     - HomeController in features/home/controllers/ (built in Phase 4; Home keeps working as it is now)
     - ReceiptHistoryView in features/ocr/scanners/receipt/views/ (Phase 3)
     - CookModeView in features/cooking/core/views/ (Phase 5)
     - LocalStorageDataSource in core/data/sources/ (not scheduled; HardcodedDataSource stays the one in config.js)
     - IntroView and IntroController in a new feature, features/intro/ (views/, controllers/, index.js with empty routes, README), registered in core/feature-registry.js. Intro is built in Phase 7, after the features it sets up.
   - Add the V4 members to the existing stubs that Phase 2 doesn't build: UserProfile introSeen (schema line and seed value false), ReceiptController loadReceipts and openReceipt, CookingController listModes, the new AIRecipeService.generateRecipe argument, HomeView's link change.
   - Headers of new or changed classes say "diagram V4". CLAUDE.md rule 3's header pattern becomes `diagram V2|V3|V4`, and rule 2 and rule 15 refer to V4.
   - CLASS-MAP: 93 classes. SCREEN-MAP: Old receipts → ReceiptHistoryView, How to cook → CookModeView, Add or edit food → FoodFormView, the five Intro screens → IntroView (Phase 7). Coming soon stays NO VIEW ON DIAGRAM.
   - ARCHITECTURE: section 2's tree and class count (93: 3 in core/data becomes 4, and the new files), section 9 (Intro in Phase 7, HomeController in Phase 4).
   - The design check and every test still pass before you go on.
1. Catalogue (shared/catalogue/):
   - FoodFamily and FoodItem (toGrams, fromGrams, matchesAlias, packsNeeded).
   - FoodCatalogue: findFamily, findItem, findByAlias, and search(text), ported from suggestFoods and lev. search returns FoodItems; a family match returns that family's first item. Say how you handled one-item and multi-item families.
   - UnitConversionService.
   - The two seed files (decisions 2, 3 and 17).
2. Inventory models:
   - StorageLocation
   - FoodBatch
   - InventoryStore, with every operation
   - InventoryTransaction (reverse, getDescription)
   - Their seeds (decisions 4, 5 and 17)
3. ExpiryEstimationService: estimateBestBefore, adjustForOpened (decision 12) and adjustForFreezing. If the prototype has no freezing rule, say what you did.
4. The nutrition seam (decision 11).
5. LocalRepository:
   - loadInventory(): the store with its batches (including used-up ones), its transactions and its cookware
   - saveInventory(): writes the store's batches and cookware, and removes any record of that inventory that is no longer in the store
   - saveTransaction()
   - the decision 1 methods
   The other methods wait for their phases.
6. The router additions (decision 9).
7. InventoryController: loadInventory, and whatever the Part A screens need.
8. KitchenView, with views/parts/, on the routes kitchen, fridge and cupboard. Fridge and cupboard set transition: 'none'. Port from the prototype:
   - the scene: the wall unit preview with "N more inside", the fruit bowl, the open shelves, the fridge (door, shelves 1 to 4, veg drawer, freezer), and the cupboard's six labelled shelves
   - the tiles: one per family per place, led by the most urgent batch, with a count badge. Food going off within 2 days (OFF) gets the "!" badge and "going off" in its accessible name.
   - the door swings on hover and tap, and the zoom into and out of the fridge and cupboard, using the prototype's timings, with no motion when it is reduced
   - the kitchen scene's position worked out from the phone's height (kg in renderVals). These are runtime layout numbers, so they stay inline.
   - the food card, on hover, keyboard focus, or a 250 ms hold (cancelled by 14 px of drift). It sits beside the food (right if it fits, otherwise left) and shows the amount, type, use-by bar and colour, where the food is kept, and macros per portion (decision 14).
   - picking: a tap toggles a pick, and the pick bar shows on all three screens (decision 10)
   - the bin and plate are drawn but do nothing until Part B
9. Tests for every rule above, listed in tools/tests.js:
   - conversions and halves, tiles grouping and order, going off, every InventoryStore operation
   - the opened rule, the nutrition fallback order and forGrams
   - catalogue search, the LocalRepository round trip, and the router additions
   - the datapoint test for FoodBatch, as Phase 1 did for UserProfile
10. Docs: CLASS-MAP, SCREEN-MAP, the READMEs of catalogue, inventory, food, cookware and macros, and ARCHITECTURE.

STOP. Report Part A (see YOUR REPORT) and wait.

TASKS, PART B
1. Drag to the bin and plate on all three screens, ported from onDown, onMove and onUp:
   - a drag starts after 6 px with a mouse or 14 px with a finger
   - the drop target counts 18 px beyond its edge, and the bin lid opens when the food comes near
   - port the ghost, the drop animation, the bump, and the hint that shows until the first drop
   - the bin calls removeBatch and the plate calls eatPortion (decision 7)
2. History and undo:
   - the history button with its count
   - the history panel: the latest 20, an Undo on each row, undone rows faded
   - the undo pop-up after a bin or plate (decision 14)
   - the message toast after add or edit, with Undo, for 3.2 s (MS.msg)
3. Add or edit food: route `foodedit`, FoodFormView, InventoryController. Params are { mode: 'add', place } or { mode: 'edit', batchId }.
   - Search: 4 suggestions, no meal prep. Picking one fills in a shop pack of it in its usual place, or the autoSpot place if its usual place is in the other screen.
   - Amount stepper: half units, or the pack / 100 rounded to 10 (at least 10).
   - Use-by stepper: down to 7 days ago.
   - Opened switch (decision 12): turning it off puts the earlier date back.
   - Move, for cupboard food only: goes back to the cupboard in Edit mode with that food picked to move.
   - Macros button: logs console.info until Phase 6.
   - Add or Save: through addItem (decision 13) and editBatch, each logged for undo. Errors go through showValidationErrors.
4. Edit mode in the fridge and cupboard (the Edit / Done button):
   - a tap on food opens Add or edit food
   - in the cupboard, move food between the shelves, the fruit bowl and the open shelves, within CAPS
   - rename shelves through StorageLocation.rename and saveStorageLocation; the new names show everywhere (food card, toasts)
   - the Add button opens Add or edit food for that place
5. My Inventory: route `inventory`, CookwareView, in kinds/cookware/.
   - The 12 Cookware icons as tiles to tick, the count, and "Add something else" (30 characters).
   - Typing a known cookware name ticks that icon instead. Duplicates are ignored.
   - Seeds: the 12 icons, with the prototype's 8 owned. InventoryStore.cookwareIds lists them.
   - Through setCookwareOwned and addCustomCookware. Removing a custom item is setCookwareOwned(id, false), and custom items you don't own are hidden.
6. markUsedUp(batchId), with transaction 'used', for Phase 4's Use soon. Add a test.
7. Tests:
   - undo restores exactly after bin, plate, add and edit
   - eating units in halves, ran-out detection, every event and its payload
   - cookware rules, shelf rename
8. Docs, as in Part A.

WHAT YOU MAY CHANGE IN design-system/
- screens.css: add only, following its M and N rules.
  - Each block goes under a one-line comment naming its screen, in the M2 order: Kitchen after Home, then Cupboard, then Fridge.
  - Add or edit food goes after Fridge, and My Inventory just before Settings.
  - Don't change existing lines.
- panpan.css: add only.
  - New tokens in section 1, one comment each, for values with no token (for example, the fridge and cupboard's see-through milk background).
  - A style used by a second screen moves to panpan.css (M3), at the end of its section.
  - Add a reduced-motion version for every new animation (M7).
  - Don't change existing lines.
- icons/icons.js: only to add a missing icon (design-system rule 5).
- components/: no changes, unless a Phase 1 component doesn't match bundle.js. Then fix it, add a test and report it.
- Report every CSS line you add, grouped by file and section.

DO NOT
- edit _reference/ or rewrite README.md
- create or edit any diagram (CLAUDE.md rule 16)
- add, rename or remove a diagram class, attribute or operation that isn't in V4. If the code needs one, stop and list it, so the team can change class-diagram.md first (it is the single source of truth).
- build later phases: receipts and scanning (3); shopping, Use soon alerts and settings (4); recipes, What Do I Cook? and consumeForRecipe (5); macro logging and the macros edit mode in the fridge and cupboard (6); FoodMatchingService (3)
- build FoodFormView.confirmRemoval: no prototype screen uses it. Leave it a stub and say so.
- add the prototype's "add it to your shopping list" offer after binning (Phase 4)
- use innerHTML, or set colours, fonts, shadows or radii outside design-system/
- commit to main or push

DONE WHEN
You check (in Node and in the code):
- the design check shows 0 problems
- every test that doesn't need a page passes; list the ones that need test-runner.html
- every class you built matches its V4 entry exactly
- CLASS-MAP marks a class built only when every one of its methods is built, and notes what is built so far for the rest
- the six V4 stubs, the rename and the V4 doc updates from task 0 are in, and CLASS-MAP has 93 rows
- SCREEN-MAP shows kitchen, fridge and cupboard built (Part A), and foodedit and inventory built (Part B)
- the READMEs list each feature's events, collections and public API; ARCHITECTURE describes the router additions, the nutrition seam and LocalRepository's extra methods
I check in Live Server:
- Part A:
  - index.html: My Kitchen against the prototype (scene, tiles, badges, going off)
  - the fridge and cupboard zooming in and out, with the kitchen zoomed behind them
  - the food card on hover and on hold
  - picking and the pick bar on all three screens
  - also ?device=se and reduced motion
  - tools/test-runner.html all passing, and tools/design-check.html at 0
- Part B:
  - drag to the bin and plate, the undo pop-up and undo from the history
  - add and edit food, the Opened switch, Move, renaming shelves
  - My Inventory
  - a reload puts the seed data back
  - test-runner and design-check again

YOUR REPORT (after each part)
- what you built, and what is still a stub, with the phase that builds it
- anything the code needed that isn't on diagram V4 (methods, arguments, attributes, calls between features), as a change list for the team; there should be none
- every CSS line you added
- where the picks live, and how the fridge and cupboard sit over the kitchen
- every assumption you made, and anything in the diagram, the prototype or these docs that looked inconsistent
