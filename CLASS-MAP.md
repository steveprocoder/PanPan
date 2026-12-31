# Class map

Every class on the class diagram (V4, `_reference/class-diagram/class-diagram.md`) and the file it lives in. Keep this up to date in the same change as the code (CLAUDE.md rule 13).

- **Diagram:** the last version that added, renamed or changed the class: V4, V3 or V2.
- **Status:** `stub` (at least one method still throws "Not built yet"; the notes say which are built), `built` (every method works), or `mock` (built, but fakes technology the app does not have yet).
- Entity models keep their fields in their schema (`schema/<name>.schema.js`), not in the class.

## Diagram classes

### Core data layer (`core/data/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| LocalRepository | «M» | `core/data/LocalRepository.js` | V4 | stub | changed in V3 and V4; async. Built: `loadUserProfile`, `saveUserProfile` (Phase 1); `loadInventory`, `saveInventory`, `saveTransaction`, and `loadCatalogue`, `loadStorageLocations`, `saveStorageLocation` (Phase 2); `loadReceipts`, `saveReceipt` (Phase 3); `loadShoppingList`, `saveShoppingList` (Phase 4); `loadSavedRecipes`, `saveRecipe` (Phase 5); `loadNutritionLog`, `saveNutritionLog`, `loadMacroGoal`, `saveMacroGoal` (Phase 6). Still a stub: `saveConfirmedImport`. Private helpers: `#registry()`, `#modelOf(collection)`, `#load(collection, id)`, `#list(collection)`, `#check(collection, model)`, `#save(collection, model)`. Exports the app's one instance, `repository` |
| DataSource | «M» | `core/data/DataSource.js` | V4 | built | «interface»; new in V3, changed in V4; async. Its methods throw "DataSource is an interface" |
| HardcodedDataSource | «M» | `core/data/sources/HardcodedDataSource.js` | V3 | built | new in V3; implements DataSource; async. Seeds from the collection registry; copies records in and out |
| LocalStorageDataSource | «M» | `core/data/sources/LocalStorageDataSource.js` | V4 | stub | new in V4; implements DataSource; async. Keeps data between visits. Not scheduled |

### Shared (`shared/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| FoodFamily | «M» | `shared/catalogue/models/FoodFamily.js` | V2 | built | schema `food-family.schema.js`, collection `foodFamilies`. Seed `shared/catalogue/data/foodFamilies.seed.js`. Its items are held in memory (`items`) |
| FoodItem | «M» | `shared/catalogue/models/FoodItem.js` | V2 | built | schema `food-item.schema.js`, collection `foodItems`. Seed `shared/catalogue/data/foodItems.seed.js` |
| FoodCatalogue | «M» | `shared/catalogue/services/FoodCatalogue.js` | V2 | built | built by `LocalRepository.loadCatalogue()`; `search` is the prototype's `suggestFoods` (no meal prep, no item twice) |
| UnitConversionService | «M» | `shared/catalogue/services/UnitConversionService.js` | V2 | built |  |
| FoodMatchingService | «M» | `shared/catalogue/services/FoodMatchingService.js` | V2 | built | Phase 3; learned corrections last the session only (saving them needs a collection: V4 candidate) |
| UserProfile | «M» | `shared/user/models/UserProfile.js` | V4 | stub | changed in V3 and V4; schema `user-profile.schema.js`, collection `userProfiles` (seed `shared/user/data/userProfiles.seed.js`). Built: `updatePreference` (Phase 1), `setExpiryAlertDays`, `enableNotifications`, `pairSmartwatch` (Phase 4). `pairHeadset` comes in Phase 7 |
| NotificationService | «M» | `shared/notifications/services/NotificationService.js` | V2 | built | async; sends through the engine `notifier-config.js` names (MockNotifier, MOCK). Made with the profile: `new NotificationService({ profile })`. `sendTimerAlert` (Phase 5) needs no profile: it doesn't depend on the notifications setting |

### Inventory master (`features/inventory/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| InventoryStore | «M» | `features/inventory/core/models/InventoryStore.js` | V2 | built | schema `inventory-store.schema.js`, collection `inventoryStores`. Seed `core/data/inventoryStores.seed.js`. Runtime fields `batches`, `transactions`, `cookware`, `catalogue`; uses FoodCatalogue, which is not on V4 (a change for the team to agree) |
| StorageLocation | «M» | `features/inventory/core/models/StorageLocation.js` | V2 | built | schema `storage-location.schema.js`, collection `storageLocations`. Seed `core/data/storageLocations.seed.js` |
| InventoryTransaction | «M» | `features/inventory/core/models/InventoryTransaction.js` | V4 | built | changed in V4. schema `inventory-transaction.schema.js`, collection `inventoryTransactions`. Seed `core/data/inventoryTransactions.seed.js` (empty) |
| InventoryController | «C» | `features/inventory/core/controllers/InventoryController.js` | V4 | built | changed in V3 and V4. Makes KitchenView's `scene` and FoodFormView's `form`. Uses NutritionService through the macros feature. `consumeForRecipe` (Phase 5) takes from the batches `poolFor` gives, as the recipe page counts them |
| FoodBatch | «M» | `features/inventory/kinds/food/models/FoodBatch.js` | V2 | built | schema `food-batch.schema.js`, collection `foodBatches`. Seed `kinds/food/data/foodBatches.seed.js` |
| ExpiryEstimationService | «M» | `features/inventory/kinds/food/services/ExpiryEstimationService.js` | V4 | built | changed in V4 |
| KitchenView | «V» | `features/inventory/kinds/food/views/KitchenView.js` | V4 | built | changed in V4. `showKitchen` has a second argument, `scene`, not on V4 (a change for the team to agree). Drawn with `views/parts/` |
| FoodFormView | «V» | `features/inventory/kinds/food/views/FoodFormView.js` | V4 | stub | V4: renamed from InventoryView. Built: `showAddItemForm`, `showEditForm`, `showValidationErrors`. `showItems` and `confirmRemoval` are used by no prototype screen. `showAddItemForm` and `showEditForm` have an extra argument, `form`, not on V4 (a change for the team to agree) |
| CookwareItem | «M» | `features/inventory/kinds/cookware/models/CookwareItem.js` | V3 | built | changed in V3; schema `cookware-item.schema.js`, collection `cookwareItems`. Seed `kinds/cookware/data/cookwareItems.seed.js` |
| CookwareView | «V» | `features/inventory/kinds/cookware/views/CookwareView.js` | V3 | built | new in V3 |

### OCR master (`features/ocr/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| OCRService | «M» | `features/ocr/core/services/OCRService.js` | V3 | built | V3: renamed from ReceiptOCRService; reads through the engine in `engines/ocr-config.js` (MockEngine today); `isReadable` is quality ≥ 0.5 |
| ScanView | «V» | `features/ocr/core/views/ScanView.js` | V3 | built | new in V3; parent of ReceiptScanView and LabelScanView; `showCameraPreview` takes `{ mock }` (not on V4) |
| Receipt | «M» | `features/ocr/scanners/receipt/models/Receipt.js` | V2 | built | schema `receipt.schema.js`, collection `receipts` |
| ReceiptLine | «M» | `features/ocr/scanners/receipt/models/ReceiptLine.js` | V2 | built | schema `receipt-line.schema.js`, collection `receiptLines`; builds V4's three conversion operations, `reject()` (Phase 0 stub only) is gone |
| ReceiptParser | «M» | `features/ocr/scanners/receipt/services/ReceiptParser.js` | V2 | built | `removeNonFoodLines` marks lines `foodLine: false` and returns only the food ones |
| ReceiptController | «C» | `features/ocr/scanners/receipt/controllers/ReceiptController.js` | V4 | built | changed in V4. `showReceipt(receipt, scene)` takes a `scene` (not on V4). `removeLine` has no button on any screen (the prototype has none). Confirmed lines enter through `InventoryController.addItem`, so `entrySource` is `manual` (V4 candidate) |
| ReceiptScanView | «V» | `features/ocr/scanners/receipt/views/ReceiptScanView.js` | V3 | built | changed in V3; extends ScanView; `showNoFoodFoundMessage` |
| ReceiptReviewView | «V» | `features/ocr/scanners/receipt/views/ReceiptReviewView.js` | V2 | built | Receipt summary. `showReceipt` takes the controller's `scene` as a second argument (not on V4) |
| ReceiptHistoryView | «V» | `features/ocr/scanners/receipt/views/ReceiptHistoryView.js` | V4 | built | new in V4; Old receipts |
| NutritionLabelParser | «M» | `features/ocr/scanners/nutrition-label/services/NutritionLabelParser.js` | V3 | built | new in V3. `findMissingValues` names profile fields (`kcalPer100g` ...); `extractServingGrams` gives null when the label has none |
| LabelScanController | «C» | `features/ocr/scanners/nutrition-label/controllers/LabelScanController.js` | V3 | built | new in V3. Also the controller of Food macros (`macroedit`). `confirmForItem` keeps a food's own numbers until the app reloads: V4 has no operation to save them |
| LabelScanView | «V» | `features/ocr/scanners/nutrition-label/views/LabelScanView.js` | V3 | built | new in V3; extends ScanView; Scan label (opened by Food macros) and Scan food (opened by My Macros) |
| LabelReviewView | «V» | `features/ocr/scanners/nutrition-label/views/LabelReviewView.js` | V3 | built | new in V3. Food macros. Its `scene` argument is not on V4 |

### Recipes master (`features/recipes/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| Recipe | «M» | `features/recipes/core/models/Recipe.js` | V4 | built | changed in V4 (a multiplicity). schema `recipe.schema.js`, collection `recipes`. Runtime fields `ingredients`, `steps`, `cookware`. Fields not on V4: `isMine`, `isPublic`. Seed `core/data/recipes.seed.js` |
| RecipeIngredient | «M» | `features/recipes/core/models/RecipeIngredient.js` | V2 | built | schema `recipe-ingredient.schema.js`, collection `recipeIngredients`. Runtime fields `item`, `family`. Seed `core/data/recipeIngredients.seed.js` |
| RecipeStep | «M» | `features/recipes/core/models/RecipeStep.js` | V2 | built | schema `recipe-step.schema.js`, collection `recipeSteps`. Runtime field `ingredients`. Seed `core/data/recipeSteps.seed.js` |
| RecipeMatch | «M» | `features/recipes/core/models/RecipeMatch.js` | V2 | built | worked out each time, never stored; schema `recipe-match.schema.js`. Runtime fields `recipe`, `availabilities` |
| IngredientAvailability | «M» | `features/recipes/core/models/IngredientAvailability.js` | V2 | built | worked out each time, never stored; schema `ingredient-availability.schema.js`. Runtime fields `ingredient`, `pool`, `substitute` |
| RecipeFilter | «M» | `features/recipes/core/models/RecipeFilter.js` | V2 | built | one for the session (`core/services/recipe-session.js`), never stored; schema `recipe-filter.schema.js` |
| RecipeRankingService | «M» | `features/recipes/core/services/RecipeRankingService.js` | V2 | built | made with the recipes to rank: `new RecipeRankingService({ recipes, units })` (not on V4). Remembers the kitchen, servings and filter of its last `rank()` or `matchRecipe()` |
| AIRecipeService | «M» | `features/recipes/core/services/AIRecipeService.js` | V4 | built | changed in V4. Gemini, asked by `backend/recipe_import.py`. `generateRecipe` gives a list of up to three (V4: one Recipe); MOCK in the demo |
| RecipeController | «C» | `features/recipes/core/controllers/RecipeController.js` | V2 | built | `generateAIRecipe` gives a list of up to three (V4: one Recipe). `swapIngredient` has no button on any screen. Gives its views a `scene` (not on V4) |
| RecipeSuggestionView | «V» | `features/recipes/core/views/RecipeSuggestionView.js` | V2 | built | `showAIUnavailableMessage` gets `why`, the error (not on V4). One view, three routes: `cook`, `recipes`, `saved` |
| RecipeDetailView | «V» | `features/recipes/core/views/RecipeDetailView.js` | V2 | built | Makes its own ShoppingListController and MacroController (`showMacrosPerServing`, Phase 6); opens `cookhow` for the CookingController |
| RecipeDatabase | «M» | `features/recipes/sources/database/services/RecipeDatabase.js` | V2 | built | async; asks the source `recipe-config.js` names: the backend's database, or sample data |
| ReelImport | «M» | `features/recipes/sources/reel-import/models/ReelImport.js` | V2 | built | schema `reel-import.schema.js`, collection `reelImports`. Not stored: the recipe keeps the link |
| VideoEvidence | «M» | `features/recipes/sources/reel-import/models/VideoEvidence.js` | V2 | built | schema `video-evidence.schema.js`, collection `videoEvidence`. Not stored |
| TranscriptionService | «M» | `features/recipes/sources/reel-import/services/TranscriptionService.js` | V2 | built | asks `backend/recipe_import.py`. No mock |
| ReelImportController | «C» | `features/recipes/sources/reel-import/controllers/ReelImportController.js` | V2 | stub | Everything but `checkAvailability` (Phase 7) is built |
| ReelImportView | «V» | `features/recipes/sources/reel-import/views/ReelImportView.js` | V2 | stub | Built: `showShareConfirmation`, `showProgress`, `showRecipeEditor`, `showMissingQuantityPrompt`, `showImportFailure`, `showManualEntryOption` |

### Cooking master (`features/cooking/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| CookingSession | «M» | `features/cooking/core/models/CookingSession.js` | V4 | built | changed in V4 (a multiplicity). schema `cooking-session.schema.js`. Lasts for the session, never stored. Runtime fields `recipe`, `timers` |
| CookingTimer | «M» | `features/cooking/core/models/CookingTimer.js` | V2 | built | schema `cooking-timer.schema.js`. Lasts for the session, never stored. Runtime field `step`; works its time left out from the time it ends |
| CookingController | «C» | `features/cooking/core/controllers/CookingController.js` | V4 | built | changed in V4. Gives its views a `scene` (not on V4). Both screens share `core/services/cooking-session.js` |
| CookModeView | «V» | `features/cooking/core/views/CookModeView.js` | V4 | built | new in V4; How to cook. AR is faded until its mode can run (Phase 7) |
| CookingView | «V» | `features/cooking/modes/phone/views/CookingView.js` | V2 | stub | Built: everything but `showSourceReference` (Phase 7). `showLogMealPrompt` is Meal done and `showCompletion` its "Logged" card (Phase 6). Makes its own MacroController |
| ARSession | «M» | `features/cooking/modes/ar/models/ARSession.js` | V2 | stub | schema `ar-session.schema.js`, collection `arSessions` |
| ARQuantityEstimate | «M» | `features/cooking/modes/ar/models/ARQuantityEstimate.js` | V2 | stub | schema `ar-quantity-estimate.schema.js`, collection `arQuantityEstimates` |
| ARTrackingService | «M» | `features/cooking/modes/ar/services/ARTrackingService.js` | V2 | stub | MOCK when built |
| ARQuantityService | «M» | `features/cooking/modes/ar/services/ARQuantityService.js` | V2 | stub | MOCK when built |
| ARController | «C» | `features/cooking/modes/ar/controllers/ARController.js` | V2 | stub |  |
| ARCookingView | «V» | `features/cooking/modes/ar/views/ARCookingView.js` | V2 | stub |  |
| ARMeasureView | «V» | `features/cooking/modes/ar/views/ARMeasureView.js` | V2 | stub |  |
| HeadsetConnection | «M» | `features/cooking/modes/headset/models/HeadsetConnection.js` | V2 | stub | schema `headset-connection.schema.js`, collection `headsetConnections` |
| HeadsetSyncService | «M» | `features/cooking/modes/headset/services/HeadsetSyncService.js` | V2 | stub | MOCK when built |
| HeadsetPanelView | «V» | `features/cooking/modes/headset/views/HeadsetPanelView.js` | V2 | stub |  |

### Shopping (`features/shopping/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| ShoppingList | «M» | `features/shopping/models/ShoppingList.js` | V2 | built | schema `shopping-list.schema.js`, collection `shoppingLists` (seed `features/shopping/data/shoppingLists.seed.js`). Its entries are held in memory (`entries`) |
| ShoppingListEntry | «M» | `features/shopping/models/ShoppingListEntry.js` | V2 | built | schema `shopping-list-entry.schema.js`, collection `shoppingListEntries` (seed `features/shopping/data/shoppingListEntries.seed.js`). Its food is held in memory (`item`) |
| ReplenishmentSuggestion | «M» | `features/shopping/models/ReplenishmentSuggestion.js` | V2 | built | schema `replenishment-suggestion.schema.js`. Worked out each time, never saved: V4's LocalRepository has no method for it |
| ShoppingListController | «C» | `features/shopping/controllers/ShoppingListController.js` | V2 | built | Making, taking off and deleting use `enter({ make })` and `editEntry` with 0 packs. `addMissingIngredients` (Phase 5) is called by the Recipe page |
| ShoppingListView | «V» | `features/shopping/views/ShoppingListView.js` | V2 | built | Shopping Day (`shopping`) and My List (`list`), drawn with `views/parts/` |

### Expiry (`features/expiry/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| ExpiryAlert | «M» | `features/expiry/models/ExpiryAlert.js` | V2 | built | schema `expiry-alert.schema.js`. Kept for the session, never saved: V4's LocalRepository has no method for it. `batches` and `words` are in memory |
| ExpiryController | «C» | `features/expiry/controllers/ExpiryController.js` | V2 | built | used by Use soon and by Home, which share `services/expiry-session.js`. `findRecipe` picks the food and opens `cook`; the link to RecipeController isn't used for it, the picks are |
| ExpiryAlertView | «V» | `features/expiry/views/ExpiryAlertView.js` | V2 | built | Use soon (`expiring`) |

### Macros (`features/macros/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| MacroValues | «M» | `features/macros/models/MacroValues.js` | V2 | built | schema `macro-values.schema.js`, collection `macroValues` |
| MacroGoal | «M» | `features/macros/models/MacroGoal.js` | V2 | built | schema `macro-goal.schema.js` (with each goal's lowest and highest), collection `macroGoals`. Seed `features/macros/data/macroGoals.seed.js` |
| MealLogEntry | «M» | `features/macros/models/MealLogEntry.js` | V2 | built | schema `meal-log-entry.schema.js`, collection `mealLogEntries`. Seed `features/macros/data/mealLogEntries.seed.js`. `portionAmount` is how many portions, `portionUnit` what one is |
| NutritionLog | «M» | `features/macros/models/NutritionLog.js` | V2 | built | schema `nutrition-log.schema.js`, collection `nutritionLogs`. Seed `features/macros/data/nutritionLogs.seed.js`. Its entries are held in memory (`entries`) |
| DailyMacroSummary | «M» | `features/macros/models/DailyMacroSummary.js` | V2 | built | schema `daily-macro-summary.schema.js`. Worked out when needed, never saved |
| NutritionProfile | «M» | `features/macros/models/NutritionProfile.js` | V2 | built | schema `nutrition-profile.schema.js`, collection `nutritionProfiles`. Its records come from the nutrition source, so it has no seed file |
| MacroEstimate | «M» | `features/macros/models/MacroEstimate.js` | V2 | built | schema `macro-estimate.schema.js`, collection `macroEstimates` |
| NutritionService | «M» | `features/macros/services/NutritionService.js` | V2 | built | `forFood` (Phase 2), the rest Phase 6. An unknown amount makes an estimate incomplete, never zero |
| NutritionDatabase | «M» | `features/macros/services/NutritionDatabase.js` | V2 | built | asks the source named in `nutrition-config.js`: the backend's database, or the same USDA values in the frontend. A food's own numbers come first; a meal prep tub has its own profile |
| MacroController | «C» | `features/macros/controllers/MacroController.js` | V2 | built | logs nothing and previews nothing while macro tracking is off |
| MacroDashboardView | «V» | `features/macros/views/MacroDashboardView.js` | V2 | built | My Macros, with MealLogView inside it. Its `scene` arguments are not on V4 |
| MealLogView | «V» | `features/macros/views/MealLogView.js` | V2 | built | adding food and the eaten list, inside My Macros |
| MacroGoalView | «V» | `features/macros/views/MacroGoalView.js` | V2 | built | the daily goals, inside Settings. Makes its own MacroController |

### Home (`features/home/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| HomeController | «C» | `features/home/controllers/HomeController.js` | V4 | built | new in V4 (Phase 4). Asks MacroController for today's calories (Phase 6), and ReelImportController (Phase 7) once that is built |
| HomeView | «V» | `features/home/views/HomeView.js` | V4 | stub | changed in V4. Built: `showNavigation` (Phase 1), `showExpiringItems`, `showActiveListIndicator` (Phase 4), `showMacroSummary` (Phase 6). `showImportShortcut` is Phase 7 |

### Settings (`features/settings/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| SettingsController | «C» | `features/settings/controllers/SettingsController.js` | V3 | stub | new in V3. Built (Phase 4): everything but `pairHeadset` (Phase 7). Recipe requests and Forget go through `showSettings`' second argument (not on V4) |
| SettingsView | «V» | `features/settings/views/SettingsView.js` | V3 | built | new in V3. Shows MacroGoalView inside the Macro tracking card. `showPairingStatus` covers the watch; the headset comes in Phase 7 |

### Intro (`features/intro/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| IntroController | «C» | `features/intro/controllers/IntroController.js` | V4 | stub | new in V4; Phase 7. `scanPlace` is a MOCK when built |
| IntroView | «V» | `features/intro/views/IntroView.js` | V4 | stub | new in V4; the five first-run screens (Phase 7) |

93 of 93 classes.

## Helpers (not on the class diagram)

Schemas (`*.schema.js`, one per entity model) are listed with their model above.

| File | What it does | Status |
|---|---|---|
| `index.html` | The app page: loads the two CSS files and `core/start.js`; holds the `.pp-phone` frame on the `.pp-shell` desk; `?device=se` for the iPhone SE size; `<meta name="panpan-data">` says demo or database; links the favicon and app icons | working |
| `core/app.js` | Boots the app: marks `?device=se`, mounts the router, mounts the notification banner and the cover for a sideways phone, registers every feature's routes, logs in and loads the account's data (or loads the demo's seeds), calls each feature's `start()`, sets `data-motion` from Settings, opens Home, suggests installing on a phone | working |
| `core/start.js` | Loads `core/app.js`; if a file can't be fetched, shows "PanPan couldn't open" with Try again | working |
| `core/feature-registry.js` | Every feature, one import line each; `collections`: shared/'s and every feature's, merged | working |
| `shared/collections.js` | The collections shared/ owns (`userProfiles`, `foodFamilies`, `foodItems`, and `mealPrepFamilies` and `mealPrepItems`, which start empty), as `{ model, seed }` | working |
| `shared/user/data/userProfiles.seed.js` | Seed: the demo user with the prototype's default settings, except the alert period (3 days, as the diagram says) | working |
| `shared/user/services/account.js` | `account`: who is logged in on the backend; sign up, log in, log out, reset a forgotten password | working |
| `shared/user/controllers/sign-in.js` | `signIn(phone, { load, explore, resetToken })`: the login before the app opens | working |
| `shared/user/views/sign-in-screen.js` | The login screen | working |
| `shared/user/tests/sign-in.test.js` | Tests for logging in and making an account (need a page) | working |
| `shared/user/tests/UserProfile.test.js` | Tests for UserProfile's operations and their limits | working |
| `shared/phone/services/install.js` | Which phone this is, the browser's install offer, and remembering that the pop-up was closed | working |
| `shared/phone/services/share.js` | What another app shared to PanPan, and the link of the iPhone shortcut | working |
| `shared/phone/views/install-prompt.js` | The pop-up that suggests adding PanPan to the Home Screen | working |
| `shared/phone/views/turn-upright.js` | "Turn your phone upright", while a phone is sideways | working |
| `shared/phone/tests/phone.test.js` | Tests for both (need a page) | working |
| `shared/errors/services/error-text.js` | `errorText(error, failed)`: what to say about a failed request, and whether trying again can help | working |
| `shared/errors/views/error-message.js` | `showError(place, { text, onRetry })`: the shared error message with "Try again" | working |
| `shared/errors/tests/error-message.test.js` | Tests for both (need a page) | working |
| `shared/notifications/services/notifier-contract.js` | The notification engine contract and `check(engine)` | working |
| `shared/notifications/services/notifier-config.js` | `NOTIFIER`, the `ENGINES` map and `makeNotifier()`: the engine switch | working |
| `shared/notifications/services/MockNotifier.js` | MOCK notification engine: emits `notification:shown`, pairs any device (`?notify=fail`) | working (MOCK) |
| `shared/notifications/views/banner.js` | `mountBanner(phone)`: the notification banner over any screen | working |
| `shared/notifications/views/message.js` | `messageSpot()`, `MESSAGE_MS`: the message after a change, with Undo, for every screen | working |
| `shared/notifications/tests/notifications.test.js` | Tests for the engine contract, the switch, the mock and NotificationService | working |
| `shared/notifications/tests/banner.test.js` | Tests for the banner (need a page) | working |
| `shared/catalogue/services/food-text.js` | How amounts and dates read: `halves`, `fmtAmt`, `amtText`, `useByText`, `shortDay`, `foodName`, `timeText` | working |
| `shared/catalogue/data/foodFamilies.seed.js` | Seed: 154 food families: 82 from the prototype, and 72 that recipes often ask for | working |
| `shared/catalogue/data/foodItems.seed.js` | Seed: their 192 items | working |
| `shared/catalogue/tests/catalogue.test.js` | Tests for the catalogue, conversions and search, and that every seeded food hangs together | working |
| `core/router.js` | Screen stack: async `go(name, params)`, `back()` and `backTo(name)`, with the card shuffle; ignores taps during a change. `backWhenIdle()` goes back once the change has ended. A route may set `params` and `keepBelow`; after going back it calls the controller's `resume()`. `onSettled` is called when a change has ended | working |
| `core/title-home.js` | `followTitle`: a tap on a screen's title goes Home | working |
| `core/browser-back.js` | `followBrowserBack`: the browser's Back button presses the screen's own Back, or closes its pop-up first | working |
| `core/tests/router.test.js` | Tests for the router | working |
| `core/tests/browser-back.test.js` | Tests for the browser's Back button with a pretend history | working |
| `core/event-bus.js` | `on` / `off` / `emit`, events named `feature:thing-happened` | working |
| `core/dom.js` | `h(tag, attrs, ...children)`, `svg(tag, attrs, ...children)` and `clear(el)` | working |
| `core/base/Model.js` | Base of every entity model: schema defaults, `validate`, `toJSON`, `fromJSON` | working |
| `core/base/View.js` | Base of every view: holds its controller, `render`, `destroy` | working |
| `core/base/Controller.js` | Base of every controller: `attach`, `enter`, `resume`, `leave` hooks for the router | working |
| `core/base/tests/Model.test.js` | Sample test for `Model` | working |
| `core/util/dates.js` | `today`, `toISODate`, `addDays`, `isISODate`, `isISODateTime` | working |
| `core/util/ids.js` | `newId(prefix)` | working |
| `core/data/config.js` | Which DataSource to use: `'database'` when the backend serves the app, else `'hardcoded'`, also when exploring without an account | working |
| `core/data/api.js` | One request to the backend, and `ApiError`; gives up after 30 seconds (110 for imports) | working |
| `core/data/remove-recipe.js` | Deletes a recipe with its ingredients and steps (no operation for it on V4) | working |
| `core/data/meal-prep-food.js` | `saveMealPrepFood`, `mealPrepFamily`: saves the food a meal prep tub is, in the person's own collections (no operation for it on V4) | working |
| `core/data/record-id.js` | A record's id, from its model's schema | working |
| `core/data/sources/DatabaseDataSource.js` | The DataSource on the backend's SQLite: the logged-in account's records. Changes asked for together go in one request, and are all saved or none | working |
| `core/data/tests/DatabaseDataSource.test.js` | Tests for DatabaseDataSource with a pretend backend | working |
| `backend/app.py` | Flask: serves the frontend and puts the API together | working |
| `backend/accounts.py` | Signing up, logging in and out | working |
| `backend/passwords.py` | Forgotten passwords: the emailed link and the new password | working |
| `backend/mail.py` | Sends email through an SMTP service | working |
| `backend/records.py` | Each account's records, and the shared recipes and nutrition values | working |
| `backend/mock_accounts.py` | The mock accounts every database has: test, and Mia's public recipes | working |
| `backend/public_recipes.py` | Other people's public recipes | working |
| `backend/recipe_import.py` | Reading a recipe link and making recipes up: the requests and their limits | working |
| `backend/safe_fetch.py` | Opens a web page, public addresses only | working |
| `backend/recipe_page.py` | Finds the recipe in a web page | working |
| `backend/social_posts.py` | A post's caption and video, with yt-dlp | working |
| `backend/gemini.py` | Asks Gemini | working |
| `backend/recipe_draft.py` | What Gemini is asked, and checking its answers | working |
| `backend/recipe_idea.py` | "Make something up": what Gemini is told, and checking the recipes it invents | working |
| `backend/meal_aim.py` | What one portion of a made-up recipe should come to, from the daily goals and today's log | working |
| `backend/try_idea.py` | Tries "Make something up" by hand with the real Gemini | working |
| `backend/preview_commit.py`, `backend/commit.txt` | Which commit a branch's preview runs, in the corner of its page. Git fills in the text file (`.gitattributes`) | working |
| `backend/database.py` | The SQLite tables, connection and seeds | working |
| `backend/tests/test_app.py` | Tests for the backend | working |
| `backend/tests/test_recipe_import.py` | Tests for reading recipe links | working |
| `backend/tests/test_recipe_idea.py` | Tests for making recipes up | working |
| `deploy/setup-email.sh` | Lets the sites on the Pi send email (asks for the Resend API key) | working |
| `deploy/setup-ai.sh` | Lets the sites on the Pi read recipe links (asks for the Gemini API key) | working |
| `deploy/panpan_deploy.py` | Publishes every GitHub branch that has the Flask backend on the Raspberry Pi (`deploy/README.md`) | working |
| `deploy/backup/panpan_backup.py` | Backs up the main site's database on the Pi, and puts a backup back | working |
| `deploy/backup/setup.sh` | Installs the nightly backup on the Pi | working |
| `deploy/backup/fetch-backups.ps1` | Copies the backups to a Windows PC | working |
| `deploy/tests/test_panpan_backup.py` | Tests for the backups | working |
| `deploy/tests/test_panpan_deploy.py` | Tests for the branch publisher | working |
| `core/data/seed-helpers.js` | `inDays(n)`, `newId(prefix)` | working |
| `core/data/tests/HardcodedDataSource.test.js` | Tests for HardcodedDataSource | working |
| `core/data/tests/LocalRepository.test.js` | Tests for LocalRepository: the profile, the kitchen, places, receipts, the shopping list, saved recipes, the food log and goals, and the one-line datapoint test | working |
| `features/inventory/index.js` | Inventory public API: `routes`, `collections`, `kinds`, `FoodCard`, `placeCard`, `cookPicks`, and for the receipt scanner `InventoryController`, `ExpiryEstimationService`, `FoodBatch`, `foodName`, `shortDay`, `fmtAmt`; for the shopping, expiry and settings screens `FoodTile`, `setPicked`, `foodCardData`, `placeText`, `amtText`, `halves`, `useByText`, `OFF_DAYS`; for recipes `poolFor` | working |
| `features/inventory/core/kind-contract.js` | The kind contract and `check(kind)` | working |
| `features/inventory/core/kinds.js` | Kinds registry: food, cookware | working |
| `features/inventory/core/tests/kind-contract.test.js` | Tests for the kind contract | working |
| `features/inventory/core/data/inventoryStores.seed.js` | Seed: the one kitchen, `inv-1` | working |
| `features/inventory/core/data/storageLocations.seed.js` | Seed: the 16 places food is kept | working |
| `features/inventory/core/data/inventoryTransactions.seed.js` | Seed: no history yet (empty) | working |
| `features/inventory/core/tests/inventory-models.test.js` | Tests for InventoryStore, StorageLocation and InventoryTransaction | working |
| `features/inventory/core/tests/InventoryController.test.js` | Tests for the scene InventoryController gives KitchenView | working |
| `features/inventory/core/tests/stock-changes.test.js` | Tests for bin, plate, used up, add, edit, move, rename and undo, and their events | working |
| `features/inventory/core/tests/cooked-food.test.js` | Tests for `consumeForRecipe`: which batches, how much, its transactions, undo and events | working |
| `features/inventory/kinds/food/kind.js` | The food kind: routes `kitchen`, `fridge`, `cupboard`, `foodedit`; collection `foodBatches` | working |
| `features/inventory/kinds/food/data/foodBatches.seed.js` | Seed: the prototype's kitchen, two meal prep tubs, and honey and lemon used up | working |
| `features/inventory/kinds/food/services/food-text.js` | Passes on `shared/catalogue/services/food-text.js` to the inventory's files | working |
| `features/inventory/kinds/food/services/food-tiles.js` | `tilesOf`: one tile per family per place, the most urgent batch first; `OFF_DAYS` | working |
| `features/inventory/kinds/food/services/food-card-data.js` | `foodCardData`: what the food card says, as plain text and numbers | working |
| `features/inventory/kinds/food/services/amount-steps.js` | `nextAmount`: how far one tap on + or − moves an amount of food | working |
| `features/inventory/kinds/food/services/food-form.js` | `foodForm`: what Add or edit food holds before it is saved, and the packs to choose from when a food has several | working |
| `features/inventory/kinds/food/services/food-changes.js` | `changeWords`: how a change reads in the history and the message after it | working |
| `features/inventory/kinds/food/services/recipe-pool.js` | `poolFor`: the batches a recipe's ingredient draws on; used by the ranking, the recipe page and cooking | working |
| `features/inventory/kinds/food/services/meal-prep.js` | `keepMealPrep`: what is left of a cooked meal, as tubs in the fridge or freezer (no operation for it on V4) | working |
| `features/inventory/core/services/in-turn.js` | `inTurn`: changes to the kitchen run one after another | working |
| `features/inventory/kinds/food/views/parts/kitchen-layout.js` | Which places each screen shows, CAPS and PREVIEW, and the scene's position from the phone's size; on a small phone the scene is drawn smaller | working |
| `features/inventory/kinds/food/views/parts/cook-picks.js` | The foods picked to cook: one set for the session, shared by the three screens | working |
| `features/inventory/kinds/food/views/parts/motion.js` | Is motion reduced, and waiting as long as a duration token says | working |
| `features/inventory/kinds/food/views/parts/screen-parts.js` | Pieces the three screens share: shelf rail and label, header, Edit and + row, the see-through zoom screen | working |
| `features/inventory/kinds/food/views/parts/KitchenScene.js` | Draws My Kitchen | working |
| `features/inventory/kinds/food/views/parts/FridgeScene.js` | Draws the Fridge | working |
| `features/inventory/kinds/food/views/parts/CupboardScene.js` | Draws the Cupboard, with Edit mode's extra shelves and name fields | working |
| `features/inventory/kinds/food/views/parts/FoodTile.js` | A food in its place: tap to pick, hover, focus or hold for the card | working |
| `features/inventory/kinds/food/views/parts/FoodCard.js` | The food card, and `placeCard` to put it beside a food | working |
| `features/inventory/kinds/food/views/parts/food-drag.js` | Dragging food to the bin and plate | working |
| `features/inventory/kinds/food/views/parts/edit-mode.js` | Edit mode: is it on, and which food is being moved; shared, never saved | working |
| `features/inventory/kinds/food/views/parts/HistoryPanel.js` | The history pop-up in My Kitchen | working |
| `features/inventory/kinds/food/tests/food.test.js` | Tests for FoodBatch, dates, texts, tiles, the food card, and the one-line datapoint test | working |
| `features/inventory/kinds/food/tests/KitchenView.test.js` | Tests for KitchenView, the shared picks and the layout | working |
| `features/inventory/kinds/food/tests/food-changes-screens.test.js` | Tests for dragging, undo, Edit mode and the food form on screen | working |
| `features/inventory/kinds/food/tests/food-form.test.js` | Tests for `foodForm` | working |
| `features/inventory/kinds/cookware/tests/cookware.test.js` | Tests for My Inventory | working |
| `features/inventory/kinds/cookware/kind.js` | The cookware kind: route `inventory`; collection `cookwareItems` | working |
| `features/inventory/kinds/cookware/data/cookwareItems.seed.js` | Seed: the 12 cookware icons, 8 owned | working |
| `features/ocr/index.js` | OCR public API: `routes`, `collections`, `scanners` (from the scanners) | working |
| `features/ocr/core/scanner-contract.js` | The scanner contract and `check(scanner)` | working |
| `features/ocr/core/scanners.js` | Scanners registry: receipt, nutrition label | working |
| `features/ocr/core/tests/scanner-contract.test.js` | Tests for the scanner contract | working |
| `features/ocr/core/CameraCapture.js` | Camera access for every scanner: `start`, `capture`, `stop`; the "camera feed" stand-in (`?camera=denied`, `?scan=blurry`, `?scan=nofood`) | working (MOCK) |
| `features/ocr/core/motion.js` | `motionReduced`, `waitFor`: a copy of the inventory helper (inventory doesn't export it) | working |
| `features/ocr/core/views/scan-message.js` | The gentle message over the camera feed, with Add food by hand | working |
| `features/ocr/core/engines/engine-contract.js` | The OCR engine contract and `check(engine)` | working |
| `features/ocr/core/engines/ocr-config.js` | `OCR_ENGINE` and the `ENGINES` map: the engine switch | working |
| `features/ocr/core/tests/ocr-engine.test.js` | Tests for the engine contract, the switch, OCRService and MockEngine | working |
| `features/ocr/core/engines/MockEngine.js` | MOCK OCR engine that OCRService reads through: plays back the scanners' `mockSamples` | working (MOCK) |
| `features/ocr/scanners/receipt/scanner.js` | The receipt scanner: `parse`, `mockSamples`, `collections`, `routes` | working |
| `features/ocr/scanners/receipt/data/mock-receipts.js` | MOCK receipt samples, or the lines `linesToPrint` gives | working (MOCK) |
| `features/ocr/scanners/receipt/data/list-lines.js` | `listLines`: the shopping list as receipt lines, for the mock to print | working (MOCK) |
| `features/ocr/scanners/receipt/data/receipts.seed.js` | Seed: the 3 old receipts | working |
| `features/ocr/scanners/receipt/data/receiptLines.seed.js` | Seed: their lines | working |
| `features/ocr/scanners/receipt/services/receipt-text.js` | Receipt texts: `fmtDate`, `itemsText`, `money` | working |
| `features/ocr/scanners/receipt/tests/receipt-models.test.js` | Tests for the parser, matching on the samples, Receipt and ReceiptLine, the datapoint | working |
| `features/ocr/scanners/receipt/tests/ReceiptController.test.js` | Tests for the three scan outcomes and the screens opening | working |
| `features/ocr/scanners/receipt/tests/receipt-review.test.js` | Tests for proposed dates, the steppers, fixing, adding and removing lines, Confirm shop and its event | working |
| `features/ocr/scanners/receipt/tests/receipt-review-screen.test.js` | Tests for the Receipt summary screen (need a page) | working |
| `features/ocr/scanners/receipt/tests/receipt-screens.test.js` | Tests for the scan screen, camera, Old receipts and the scan's stack (need a page) | working |
| `features/ocr/scanners/receipt/tests/list-lines.test.js` | Tests that the printed list parses and matches back, with every third line amber | working |
| `features/ocr/scanners/receipt/tests/no-list.js` | `emptyTheAppsList`: for tests that expect the samples, not the list | working |
| `shared/catalogue/tests/FoodMatchingService.test.js` | Tests for FoodMatchingService | working |
| `features/ocr/scanners/nutrition-label/scanner.js` | The nutrition label scanner: `parse`, `mockSamples`, routes `scan-label` and `macroedit` | working |
| `features/ocr/scanners/nutrition-label/data/mock-labels.js` | MOCK label samples: `LABEL_FOODS` (with assumed grams), the label printers, `labelSamples` | working (MOCK) |
| `features/ocr/scanners/nutrition-label/tests/label.test.js` | Tests for the label parser, the mock label values and LabelScanController | working |
| `features/ocr/scanners/nutrition-label/services/food-numbers.js` | The numbers on Food macros while they are changed: steps, limits, a portion to per 100 g and back | working |
| `features/ocr/scanners/nutrition-label/services/label-details.js` | `labelDetails`: a packaged food's name, what one serving is called and its kind of food | working |
| `features/ocr/scanners/nutrition-label/tests/label-screen.test.js` | Tests for Scan label and Food macros on a page (need a page) | working |
| `features/ocr/scanners/nutrition-label/tests/food-macros.test.js` | Tests for Food macros without a page | working |
| `features/recipes/index.js` | Recipes public API: `routes` (`cook`, `recipes`, `saved`, `recipe`, `draft`), `collections`, `sources`, and for cooking `heroIcons`, `iconOf`, `ingredientAmount`, `timeText` | working |
| `features/recipes/core/source-contract.js` | The source contract and `check(source)` | working |
| `features/recipes/core/sources.js` | Sources registry: database, AI generated, reel import, public | working |
| `features/recipes/core/tests/source-contract.test.js` | Tests for the source contract | working |
| `features/recipes/core/data/recipes.seed.js` | Seed: the two saved recipes | working |
| `features/recipes/core/data/recipeIngredients.seed.js` | Seed: their ingredients | working |
| `features/recipes/core/data/recipeSteps.seed.js` | Seed: their steps | working |
| `features/recipes/core/services/recipe-session.js` | What every RecipeController shares for the session: the one RecipeFilter, and the recipes the AI made up | working |
| `features/recipes/core/services/mock-ideas.js` | MOCK "Make something up" for the demo: three canned recipes | working (MOCK) |
| `features/recipes/core/services/recipe-text.js` | How recipes read: the whole time, the first foods' pictures, an ingredient's amount | working |
| `features/recipes/core/services/recipe-scenes.js` | What the recipe screens draw, as plain text and numbers: `pickTiles`, `recipeCard`, `recipePage` | working |
| `features/recipes/core/data/mock-recipes.js` | Mock recipes for the backend's test account and Mia | working |
| `features/recipes/core/services/own-recipes.js` | Your own recipes and made-up ones: starting one, its ids, and when it is finished | working |
| `features/recipes/core/services/recipe-link.js` | Finds the link in pasted or shared text, and says where it goes | working |
| `features/recipes/core/services/recipe-rows.js` | A Recipe from a source's plain row | working |
| `features/recipes/core/views/parts/WhatDoICook.js` | Draws What Do I Cook? | working |
| `features/recipes/core/views/parts/RecipeIdeas.js` | Draws Recipe ideas, with "Make something up" and its three recipes | working |
| `features/recipes/core/views/parts/MakingUp.js` | The loading picture over Recipe ideas while recipes are made up: PanPan tosses your foods over a bar that fills (Claude Design's Pan Toss; the drawings are `design-system/assets/toss-*.svg`) | working |
| `features/recipes/core/views/parts/SavedRecipes.js` | Draws Recipes (Browse recipes): its tabs, "What have I got ingredients for?" and the cards | working |
| `features/recipes/core/views/parts/AddRecipe.js` | "Add a recipe" on Saved: the three ways, and the box for a link | working |
| `features/recipes/core/views/parts/MatchCard.js` | A recipe card with its badge and missing cookware | working |
| `features/recipes/core/views/parts/RecipeSummary.js` | The Recipe page's top card: pictures, time, servings, what is ready, cookware | working |
| `features/recipes/core/views/parts/RecipeIngredients.js` | The Recipe page's ingredients, ticks and buttons | working |
| `features/recipes/core/tests/recipe-models.test.js` | Tests for the six recipe models | working |
| `features/recipes/core/tests/RecipeRankingService.test.js` | Tests for the ranking (the evidence for T2.3) | working |
| `features/recipes/core/tests/RecipeController.test.js` | Tests for RecipeController, with a time limit on `suggestRecipes` | working |
| `features/recipes/core/tests/suggestion-screens.test.js` | Tests for What Do I Cook?, Recipe ideas and Saved (need a page) | working |
| `features/recipes/core/tests/ai-ideas.test.js` | Tests for "Make something up", what is turned down and the ai-generated source | working |
| `features/recipes/core/tests/ai-ideas-screens.test.js` | Tests for "Make something up" on its screens (need a page) | working |
| `features/recipes/core/tests/making-up.test.js` | Tests for the loading picture (MakingUp): the foods it tosses, the bar, showing it again and taking it away (need a page) | working |
| `features/recipes/core/tests/ready-bar.test.js` | Tests for "What have I got ingredients for?" on Recipes: each tab, unfinished recipes, the closest three, the kitchen changing (need a page) | working |
| `features/recipes/core/tests/recipe-flow.test.js` | Tests for "What do I cook?" asking at once: the picture, one request at a time, nothing asked twice, other foods, failing and Back (need a page) | working |
| `features/recipes/core/tests/recipe-page.test.js` | Tests for the Recipe page (need a page) | working |
| `features/recipes/core/tests/recipe-link.test.js` | Tests for finding a link and where it goes | working |
| `features/recipes/core/tests/own-recipes.test.js` | Tests for your own and other people's recipes on the recipe screens (need a page) | working |
| `features/recipes/core/tests/recipe-screen-setup.js` | What the recipe screen tests share | working |
| `features/recipes/sources/database/source.js` | The recipe database source (RecipeDatabase) | working |
| `features/recipes/sources/database/services/recipe-config.js` | Which recipe source to use: `database` with the backend, else `sample` | working |
| `features/recipes/sources/database/services/DatabaseRecipeSource.js` | The recipe source on the backend's database | working |
| `features/recipes/sources/database/services/recipe-source-contract.js` | The recipe database's source contract and `check(source)` | working |
| `features/recipes/sources/database/services/SampleRecipeSource.js` | The sample recipe source (`?recipes=offline`) | working |
| `features/recipes/sources/database/data/recipes-sample.js` | Sample data: the prototype's nine recipes, with grams, steps and timers | working |
| `features/recipes/sources/database/tests/RecipeDatabase.test.js` | Tests for the recipe database seam and the sample data | working |
| `features/recipes/sources/ai-generated/source.js` | The AI generated source: the recipes made up this session | working |
| `features/recipes/sources/reel-import/source.js` | The reel import source: offers no recipes itself | working |
| `features/recipes/sources/reel-import/services/recipe-draft.js` | What Check recipe shows and changes, and what the recipe still needs | working |
| `features/recipes/sources/reel-import/views/parts/RecipeEditor.js` | Draws Check recipe | working |
| `features/recipes/sources/reel-import/tests/check-recipe.test.js` | Tests for Check recipe (need a page) | working |
| `features/recipes/sources/reel-import/tests/read-link.test.js` | Tests for reading the recipe behind a link (need a page) | working |
| `features/recipes/sources/public/source.js` | The public source: other people's recipes | working |
| `features/recipes/sources/public/services/PublicRecipes.js` | Other people's public recipes, from the backend | working |
| `features/recipes/sources/public/tests/PublicRecipes.test.js` | Tests for the public recipes | working |
| `features/cooking/index.js` | Cooking public API: `routes` (`cookhow`, `cook-phone`), `collections` (none), `modes` | working |
| `features/cooking/core/mode-contract.js` | The mode contract and `check(mode)` | working |
| `features/cooking/core/modes.js` | Modes registry: phone, AR, headset | working |
| `features/cooking/core/tests/mode-contract.test.js` | Tests for the mode contract | working |
| `features/cooking/core/services/cooking-session.js` | The one cooking session and the tick of its timers; emits `cooking:timer-changed` | working |
| `features/cooking/core/services/cooking-text.js` | How a timer reads: `mmss`, `percentLeft`, `timerChipText` | working |
| `features/cooking/core/tests/cooking-models.test.js` | Tests for CookingSession and CookingTimer | working |
| `features/cooking/core/tests/CookingController.test.js` | Tests for CookingController and the shared session | working |
| `features/cooking/core/tests/cooking-screens.test.js` | Tests for How to cook and Cook with phone (need a page) | working |
| `features/cooking/core/tests/meal-prep.test.js` | Tests: keeping the rest of a meal, cooking it twice, undo, and a save that fails | working |
| `features/cooking/core/tests/cooking-kit.js` | What the cooking tests share | working |
| `features/cooking/modes/phone/mode.js` | Phone mode: opens `cook-phone` | working |
| `features/cooking/modes/phone/views/parts/MealDone.js` | Meal done: how much you ate, its macros, where the rest is kept, and the way Home or to My Macros | working |
| `features/cooking/modes/ar/mode.js` | AR mode (falls back to phone) | stub functions |
| `features/cooking/modes/headset/mode.js` | Headset mode (falls back to phone) | stub functions |
| `features/shopping/index.js` | Shopping public API: `routes`, `collections`, `ShoppingListController`, `ShoppingListEntry`, `listUndo`, `start` | working |
| `features/shopping/data/shoppingLists.seed.js` | Seed: one draft list, `list-1` | working |
| `features/shopping/data/shoppingListEntries.seed.js` | Seed: honey and lemon, which have run out | working |
| `features/shopping/services/current-list.js` | `currentList`, `changeList`: the one path for every list change | working |
| `features/shopping/services/entries.js` | `fillEntry`, `entryForFamily`, `entryOfFamily`: entries from food | working |
| `features/shopping/services/suggestions.js` | Shopping Day's three rows, worked out from the kitchen | working |
| `features/shopping/services/list-listener.js` | `start()`: the list follows food running out, undo and Confirm shop | working |
| `features/shopping/services/list-undo.js` | `listUndo`: which entry a kitchen change added, for the session | working |
| `features/shopping/views/parts/ShoppingDay.js` | Draws Shopping Day | working |
| `features/shopping/views/parts/MyList.js` | Draws My List | working |
| `features/shopping/tests/shopping-models.test.js` | Tests for the three models and the one-line datapoint test | working |
| `features/shopping/tests/ShoppingListController.test.js` | Tests for ShoppingListController | working |
| `features/shopping/tests/add-missing.test.js` | Tests for `addMissingIngredients` | working |
| `features/shopping/tests/list-listener.test.js` | Tests for the listener | working |
| `features/shopping/tests/shopping-screens.test.js` | Tests for both screens (need a page) | working |
| `features/expiry/index.js` | Expiry public API: the `expiring` route, `ExpiryController`, and `expirySession` for tests | working |
| `features/expiry/services/expiry-session.js` | The food kept and the alerts made this session, shared by every ExpiryController | working |
| `features/expiry/services/alert-text.js` | `alertWords`: what an alert says | working |
| `features/expiry/tests/ExpiryController.test.js` | Tests for ExpiryAlert and ExpiryController | working |
| `features/expiry/tests/use-soon-screen.test.js` | Tests for Use soon (need a page) | working |
| `features/macros/index.js` | Macros public API (listed in its README): `routes`, `collections`, `start`, the controller, goals view and services other features use | working |
| `features/macros/data/macroGoals.seed.js` | Seed: the demo's daily goals | working |
| `features/macros/data/nutritionLogs.seed.js` | Seed: the demo's food log, `log-1` | working |
| `features/macros/data/mealLogEntries.seed.js` | Seed: breakfast today and the six days before it | working |
| `features/macros/services/default-goals.js` | `DEFAULT_GOALS`: the goals of someone who hasn't set any | working |
| `features/macros/services/portions.js` | One portion of a food and what it holds: 1 unit, or 100 g or ml, unless the person set another | working |
| `features/macros/services/own-nutrition.js` | `ownNutrition`: a food's own numbers, kept until the app reloads | working |
| `features/macros/services/meal-profile.js` | `mealProfile`: the NutritionProfile of a tub of a cooked meal | working |
| `features/macros/services/macro-text.js` | How macros and logged amounts are rounded and read | working |
| `features/macros/services/macro-tag.js` | `macroTag`: the calorie tag on My List and Receipt summary | working |
| `features/macros/services/meal-type.js` | `mealTypeAt`: which meal a time of day belongs to | working |
| `features/macros/services/daily-totals.js` | `summaryOf`: what some entries add up to; `dayOf`, `localTime` | working |
| `features/macros/services/log-entries.js` | `newEntry`, `foodEntry`: makes the MealLogEntry for a food or a meal | working |
| `features/macros/services/current-log.js` | `changeLog`, `inTurn`: the one way the log is changed, one change after another; emits `macros:changed` | working |
| `features/macros/services/day-scene.js` | What My Macros says about a day and its week, as plain text and numbers | working |
| `features/macros/services/about-to-add.js` | The food about to be logged: found, scanned or typed in | working |
| `features/macros/services/plate-listener.js` | `followPlate`: logs food dragged to the plate, and takes it off again on Undo | working |
| `features/macros/views/parts/StepRow.js` | A row with − and + | working |
| `features/macros/views/parts/keep-focus.js` | `keepFocus`: draws again without losing the keyboard's place | working |
| `features/macros/views/parts/log-message.js` | `showLogMessage`: "Added banana to your calories…" with Undo | working |
| `features/macros/tests/macro-models.test.js` | Tests for the models, how amounts read, and what recipes add up to | working |
| `features/macros/tests/MacroController.test.js` | Tests for MacroController without a page | working |
| `features/macros/tests/macros-screen.test.js` | Tests for My Macros (need a page) | working |
| `features/macros/tests/plate-listener.test.js` | Tests for the plate and its Undo | working |
| `features/macros/tests/macros-kit.js` | What the macros tests share | working |
| `features/macros/tests/usda-nutrition.test.js` | Tests for the USDA values and the estimates beside them | working |
| `features/macros/data/usda-foods.js` | Which USDA food each of PanPan's foods is | working |
| `features/macros/data/nutrition-usda.js` | USDA's nutrition per 100 g, written by `tools/import-usda.mjs` | working |
| `features/macros/data/nutrition-sample.js` | PanPan's estimates per 100 g for every seeded food, used where USDA has no fair match | working |
| `features/macros/services/nutrition-config.js` | Which nutrition source to use: `database` with the backend, else `usda` | working |
| `features/macros/services/UsdaNutritionSource.js` | The nutrition source without the backend: USDA's values, then the estimates | working |
| `features/macros/services/DatabaseNutritionSource.js` | The nutrition source on the backend's database, and `loadNutrition()` | working |
| `features/macros/services/nutrition-source-contract.js` | The nutrition source contract and `check(source)` | working |
| `features/macros/services/SampleNutritionSource.js` | The nutrition source with the estimates alone | working |
| `features/macros/tests/nutrition.test.js` | Tests for the nutrition seam | working |
| `features/home/index.js` | Home public API: the `home` route | working |
| `features/home/tests/HomeController.test.js` | Tests for HomeController | working |
| `features/home/tests/home-screen.test.js` | Tests for Home's chip, bubble and buttons (need a page) | working |
| `features/settings/index.js` | Settings public API: the `settings` route | working |
| `features/settings/data/mocks.js` | `MOCKS`: what the app fakes, for "What's mocked" | working |
| `features/settings/tests/SettingsController.test.js` | Tests for SettingsController, recipe requests, Forget and Reset demo | working |
| `features/settings/tests/settings-screen.test.js` | Tests for Settings (need a page) | working |
| `features/intro/index.js` | Intro public API | working (empty) |
| `features/_template/index.js` | Template: copy to start a new feature | template |
| `features/inventory/_template/kind.js` | Template: a new inventory kind | template |
| `features/ocr/_template/scanner.js` | Template: a new scanner | template |
| `features/recipes/_template/source.js` | Template: a new recipe source | template |
| `features/cooking/_template/mode.js` | Template: a new cooking mode | template |
| `tools/design-check.html` | Lists every break of the design and import rules; must show 0 problems | working |
| `tools/design-check.test.js` | Tests for the design check: one broken sample per rule, and a clean one | working |
| `tools/transition-check.html` | Two test screens to watch the card shuffle forward and back, with a reduced motion switch | working |
| `tools/design-check.js` | The rules design-check.html runs (also runnable in Node) | working |
| `tools/test-runner.html` | Runs every test file listed in `tools/tests.js` | working |
| `tools/tests.js` | One line per test file | working |
| `tools/seed-files.js` | What `backend/seed/` must hold, from the frontend's seed files | working |
| `tools/seed-files.test.js` | Checks that `backend/seed/` is up to date | working |
| `tools/export-seeds.mjs` | Writes `backend/seed/` (run with Node) | working |
| `tools/import-usda.mjs` | Writes `nutrition-usda.js` from USDA's download (run with Node) | working |
| `tools/assert.js` | `assert`, `equal`, `deepEqual`, `throws`, `rejects` | working |
| `design-system/components/index.js` | The `PanPan` namespace: the only import path for components | working |
| design-system/components/ (15 files) | The 15 components, listed one by one in `design-system/components/CATALOGUE.md` | working |
| `design-system/components/behaviours.js` | `.pp-fit` shrinking, tap-away, and the `cx` / `omit` prop helpers. Text that can end in … shrinks less | working |
| `design-system/components/tests/components.test.js` | One test per component | working |
| `design-system/icons/icons.js` | The PanPan.Emoji drawings, `EMOJI`, `EMOJI_GROUPS` and `iconSrc` | working |
| `design-system/specimen.html` | Every token and component in every state, to compare with the prototype by eye | working |
