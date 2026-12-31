# Screen map

Every screen in the prototype (`_reference/prototype/`), the view on the class diagram that shows it, its feature and the build phase (ARCHITECTURE.md section 9). Keep this up to date in the same change as the code (CLAUDE.md rule 13).

- **Screen** is the prototype's `data-screen-label`; **key** is its screen name in `prototype-logic.js` (`SCREENS`).
- A screen with no view on the class diagram is flagged **NO VIEW ON DIAGRAM**. It is not built until the team adds a view to the diagram (CLAUDE.md rule 15).
- **Key** is also the route name: `router.go('kitchen')` opens My Kitchen once it is built (Home's buttons use these keys).
- Status today: built are Home (its video chip waits), the kitchen screens, My Inventory and Add or edit food (Phase 2), the scan and receipt screens (Phase 3), Shopping Day, My List, Settings and Use soon (Phase 4), the recipe screens, How to cook and Cook with phone (Phase 5), and My Macros, Food macros, Meal done and the daily goals (Phase 6). Check recipe is built for typing a recipe in; reading a link waits. Every other view is a stub.

## App screens (`PanPan Prototype.dc.html`, 25)

| # | Screen | Key | View | Feature | Phase | Notes |
|---|---|---|---|---|---|---|
| 1 | Home | `home` | HomeView | home | 1 | **built**: navigation (Phase 1), the use-soon chip and the list bubble (Phase 4), today's calories (`showMacroSummary`, Phase 6). From TikTok (Phase 7) waits |
| 2 | My Kitchen | `kitchen` | KitchenView | inventory/food | 2 | **built**: the scene, food card, picks, dragging to the bin and plate, history and undo. The pick bar's Cook opens Recipe ideas (`recipes`) with `{ make: true }` |
| 3 | Fridge | `fridge` | KitchenView | inventory/food | 2 | **built**: zooms out of the kitchen, which stays behind it; drawn with `views/parts/`. Dragging, Edit mode and + |
| 4 | Cupboard | `cupboard` | KitchenView | inventory/food | 2 | **built**: as Fridge; Edit mode also moves food and renames shelves |
| 5 | Shopping Day | `shopping` | ShoppingListView | shopping | 4 | **built**: picking what to buy: `showSuggestions`, the search and its chips. Opens My List, Scan Receipt and Old receipts |
| 6 | My List | `list` | ShoppingListView | shopping | 4 | **built**: the list itself: `showList`, `showGroupedEntries`, `showBasketProgress`. Grouped by kind of food, as on the diagram; the prototype's list is flat |
| 7 | Scan Receipt | `scan-receipt` | ReceiptScanView | ocr/receipt | 3 | **built**. Opened from Shopping Day and My List; the mock prints the shopping list. The same screen in label or food mode ("Scan label", "Scan food") is LabelScanView (ocr/nutrition-label, route `scan-label`), extends ScanView; built (Part B). Food macros opens Scan label and My Macros opens Scan food |
| 8 | What Do I Cook? | `cook` | RecipeSuggestionView | recipes | 5 | **built**: "My ingredients", tapped to pick: `showFilters` (RecipeFilter `prioritisedFamilyIds`), food going off first. Shares its picks with the kitchen and Use soon. "What do I cook?" opens `recipes` with `{ make: true }`, which asks for three recipes at once (Gemini; canned in the demo). "Browse recipes" opens `saved` |
| 9 | Old receipts | `receipts` | ReceiptHistoryView | ocr/receipt | 3 | **built**: `showReceipts`, `showEmptyMessage`; opens one in ReceiptReviewView. Opened from Shopping Day; no time of day, `purchaseDate` is a date |
| 10 | Receipt summary | `receipt` | ReceiptReviewView | ocr/receipt | 3 | built (Part B): rows with ~kcal tag, proposed date and amount steppers, amber lines to fix, search for missed food, Confirm shop, Receipt photo. Opened by a scan and by a row of Old receipts; `?start=receipt&receiptId=rcpt-3` opens an old one |
| 11 | Recipe ideas | `recipes` | RecipeSuggestionView | recipes | 5 | **built**: opened by "What do I cook?" and the kitchen's Cook (`{ make: true }`), it shows the loading picture at once, then three made-up recipes to pick from; the same foods and time ask nothing twice. Opened without `make` it asks nothing: the best three, by `showMatches`, or `showClosestMatches` when none has everything; ≤ 15 and ≤ 30 min. No meal or diet chips (no fields on V4). "Make something up" gives three recipes to pick from (Gemini; canned in the demo, after 5 seconds) and three others when you say what put you off, with the shared error message when it fails. While they are made, PanPan tosses the foods sent over a loading bar (MakingUp), over the cards and under the header |
| 12 | My Inventory | `inventory` | CookwareView | inventory/cookware | 2 | **built**: the cookware you own (not FoodFormView) |
| 13 | Settings | `settings` | SettingsView | settings | 4 | **built**, with recipe requests and what PanPan has learned, for "Make something up" (not in the prototype), without the headset (Phase 7) and the prototype's Preview alert and Show mock labels; the daily goals inside the Macro tracking card are MacroGoalView (macros, Phase 6) |
| 14 | Recipe | `recipe` | RecipeDetailView | recipes | 5 | **built**: opened with `{ recipeId }`. Servings, what is missing or standing in, ticks, Add missing, Scan receipt, the heart. What one portion holds (`showMacrosPerServing`, Phase 6). No Just bought (no operation on V4) |
| 15 | How to cook | `cookhow` | CookModeView | cooking | 5 | **built**: picks the mode (AR or phone): `showModes`, `showModeUnavailable`. AR is faded until Phase 7. Opened with `{ recipe, servings }` |
| 16 | Cook with phone | `steps` | CookingView | cooking/phone | 5 | **built**: the route is `cook-phone`, the phone mode's, not the prototype's key. Steps and timers, then Meal done |
| 17 | Cook with AR | `ar` | ARCookingView | cooking/ar | 7 | measuring is ARMeasureView; "Send to headset" is HeadsetPanelView (cooking/headset) |
| 18 | Recipes (was Saved) | `saved` | RecipeSuggestionView | recipes | 5 | **built**: `showMatches`, for three tabs: Everyone (it opens on this), Saved, Mine. Under the tabs, "What have I got ingredients for?" leaves only the tab's finished recipes you have enough of everything for, food going off first, or the closest three with a line when there are none. "Add a recipe" drops down: write my own, video or post, website. They open Check recipe (`draft`) |
| 19 | My Macros | `macros` | MacroDashboardView | macros | 6 | **built**: the day, its totals and the week. Adding food (search, type, scan) and the eaten list are MealLogView. The "Mock" chip shows only on a scanned label |
| 20 | Food macros | `macroedit` | LabelReviewView | ocr/nutrition-label | 6 | **built**, with LabelScanController. Opened with `{ itemId }` by the Macros button on Add or edit food and the calorie tags on My List and Receipt summary. A food's own numbers last until the app reloads |
| 21 | Meal done | `meal` | CookingView | cooking/phone | 6 | **built**: `showLogMealPrompt`, on the `cook-phone` route after the last step; logs through its own MacroController, then `showCompletion` says so. The Meal prep card keeps the rest as tubs in the fridge (3 days) or freezer (a month), or not at all, through a helper (no operation on V4) |
| 22 | Use soon | `expiring` | ExpiryAlertView | expiry | 4 | **built**: opened by Home's chip. Cook with it picks the food and opens What Do I Cook? |
| 23 | Check recipe | `draft` | ReelImportView | recipes/reel-import | 7 | **partly built**: `showRecipeEditor`, `showMissingQuantityPrompt`, `showShareConfirmation`, `showProgress`, `showImportFailure`, `showManualEntryOption`. Makes and changes your own recipes, public or private. Opened with nothing, `{ link }` or `{ recipeId }`, also from the phone's Share menu. The link is kept, then read (page, caption or video) and the recipe filled in to be checked |
| 24 | Add or edit food | `foodedit` | FoodFormView | inventory/food | 2 | **built**: `showAddItemForm`, `showEditForm`. Its Macros button opens Food macros. Chips choose between a food's packs |
| 25 | Coming soon | `soon` | **NO VIEW ON DIAGRAM** | none | none | a placeholder screen |

## Intro screens (`Intro.dc.html`, 5)

First-run setup, on the class diagram since V4. IntroView shows all five as steps (`showStep`), so these keys are steps, not route names (`kitchen`, `macros` and `recipes` are also app screens).

| # | Screen | Key | View | Feature | Phase |
|---|---|---|---|---|---|
| 1 | Intro: welcome | `hello` | IntroView | intro | 7 |
| 2 | Intro: your kitchen | `kitchen` | IntroView | intro | 7 |
| 3 | Intro: your macros | `macros` | IntroView | intro | 7 |
| 4 | Intro: your recipes | `recipes` | IntroView | intro | 7 |
| 5 | Intro: all set | `done` | IntroView | intro | 7 |

## Screens not in the prototype

| Screen | File | When |
|---|---|---|
| Log in | `shared/user/views/sign-in-screen.js` | before Home, when the backend serves the app and nobody is logged in; Explore without an account opens the demo; Forgot password? emails a link that opens it asking for a new password. **NO VIEW ON DIAGRAM** |
| Install pop-up | `shared/phone/views/install-prompt.js` | over Home in a phone's browser, until it is closed once (`?install=ios` or `?install=android` shows it anywhere). **NO VIEW ON DIAGRAM** |
| Turn your phone upright | `shared/phone/views/turn-upright.js` | while a phone is held sideways. **NO VIEW ON DIAGRAM** |

## Diagram views without a screen of their own

| View | Where it appears |
|---|---|
| ScanView | parent of ReceiptScanView and LabelScanView; never shown by itself |
| LabelScanView | the Scan screen (`scan-label`) in label or food mode |
| MealLogView | inside My Macros |
| MacroGoalView | the daily goals inside Settings |
| ARMeasureView | inside Cook with AR |
| HeadsetPanelView | "Send to headset" inside Cook with AR |
