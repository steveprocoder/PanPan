# Screen map

Every screen in the prototype (`_reference/prototype/`), the view on the class diagram that shows it, its feature and the build phase (ARCHITECTURE.md section 9). Keep this up to date in the same change as the code (CLAUDE.md rule 13).

- **Screen** is the prototype's `data-screen-label`; **key** is its screen name in `prototype-logic.js` (`SCREENS`).
- A screen with no view on the class diagram is flagged **NO VIEW ON DIAGRAM**. It is not built until the team adds a view to the diagram (CLAUDE.md rule 15).
- **Key** is also the route name: `router.go('kitchen')` opens My Kitchen once it is built (Home's buttons use these keys).
- Status today: Home is built (Phase 1), and My Kitchen, Fridge and Cupboard (Phase 2, Part A). Every other view is a stub.

## App screens (`PanPan Prototype.dc.html`, 25)

| # | Screen | Key | View | Feature | Phase | Notes |
|---|---|---|---|---|---|---|
| 1 | Home | `home` | HomeView | home | 1 | **built** (Phase 1): navigation; the chip strip and list bubble come with their data (Phases 4 to 7) |
| 2 | My Kitchen | `kitchen` | KitchenView | inventory/food | 2 | **built** (Part A): the scene, food card, picks and pick bar; the bin, plate and history are drawn and work in Part B |
| 3 | Fridge | `fridge` | KitchenView | inventory/food | 2 | **built** (Part A): zooms out of the kitchen, which stays behind it; drawn with `views/parts/`. Bin, plate, Edit and + work in Part B |
| 4 | Cupboard | `cupboard` | KitchenView | inventory/food | 2 | **built** (Part A): as Fridge |
| 5 | Shopping Day | `shopping` | ShoppingListView | shopping | 4 | picking what to buy: `showSuggestions` |
| 6 | My List | `list` | ShoppingListView | shopping | 4 | the list itself: `showList`, `showGroupedEntries`, `showBasketProgress` |
| 7 | Scan Receipt | `scan` | ReceiptScanView | ocr/receipt | 3 | the same screen in label or food mode ("Scan label", "Scan food") is LabelScanView (ocr/nutrition-label), extends ScanView |
| 8 | What Do I Cook? | `cook` | RecipeSuggestionView | recipes | 5 | picking key ingredients: `showFilters` (RecipeFilter `prioritisedFamilyIds`) |
| 9 | Old receipts | `receipts` | **NO VIEW ON DIAGRAM** | ocr/receipt | 3 | a list of past receipts; `LocalRepository.loadReceipts()` exists, but no view shows a list. Closest: ReceiptReviewView |
| 10 | Receipt summary | `receipt` | ReceiptReviewView | ocr/receipt | 3 | |
| 11 | Recipe ideas | `recipes` | RecipeSuggestionView | recipes | 5 | "Make something up" uses the `ai-generated` source (Phase 7) |
| 12 | My Inventory | `inventory` | CookwareView | inventory/cookware | 2 | the cookware you own (not InventoryView) |
| 13 | Settings | `settings` | SettingsView | settings | 4 | the daily goals inside it are MacroGoalView (macros, Phase 6) |
| 14 | Recipe | `recipe` | RecipeDetailView | recipes | 5 | |
| 15 | How to cook | `cookhow` | **NO VIEW ON DIAGRAM** | cooking | 5 | picks the mode (AR or phone). Closest: `ReelImportView.showCookOptions`, RecipeDetailView |
| 16 | Cook with phone | `steps` | CookingView | cooking/phone | 5 | |
| 17 | Cook with AR | `ar` | ARCookingView | cooking/ar | 7 | measuring is ARMeasureView; "Send to headset" is HeadsetPanelView (cooking/headset) |
| 18 | Saved recipes | `saved` | RecipeSuggestionView | recipes | 5 | its "Upload from TikTok / Instagram" card is ReelImportView (recipes/reel-import, Phase 7) |
| 19 | My Macros | `macros` | MacroDashboardView | macros | 6 | adding food (search, type, scan) is MealLogView |
| 20 | Food macros | `macroedit` | MealLogView | macros | 6 | values read from a label are LabelReviewView (ocr/nutrition-label) |
| 21 | Meal done | `meal` | CookingView | cooking/phone | 6 | `showCompletion`, `showLogMealPrompt`; logs through MacroController |
| 22 | Use soon | `expiring` | ExpiryAlertView | expiry | 4 | |
| 23 | Check recipe | `draft` | ReelImportView | recipes/reel-import | 7 | `showRecipeEditor`, `showMissingQuantityPrompt` |
| 24 | Add or edit food | `foodedit` | InventoryView | inventory/food | 2 | `showAddItemForm`, `showEditForm` |
| 25 | Coming soon | `soon` | **NO VIEW ON DIAGRAM** | none | none | a placeholder screen |

## Intro screens (`Intro.dc.html`, 5)

The first-run Intro flow is not on the class diagram yet, so it is not built (`_reference/README.md`).

| # | Screen | Key | View | Feature | Phase |
|---|---|---|---|---|---|
| 1 | Intro: welcome | `hello` | **NO VIEW ON DIAGRAM** | none | not scheduled |
| 2 | Intro: your kitchen | `kitchen` | **NO VIEW ON DIAGRAM** | none | not scheduled |
| 3 | Intro: your macros | `macros` | **NO VIEW ON DIAGRAM** | none | not scheduled |
| 4 | Intro: your recipes | `recipes` | **NO VIEW ON DIAGRAM** | none | not scheduled |
| 5 | Intro: all set | `done` | **NO VIEW ON DIAGRAM** | none | not scheduled |

## Diagram views without a screen of their own

| View | Where it appears |
|---|---|
| ScanView | parent of ReceiptScanView and LabelScanView; never shown by itself |
| LabelScanView | the Scan screen (`scan`) in label or food mode |
| LabelReviewView | inside Food macros |
| MealLogView | inside My Macros, and as Food macros |
| MacroGoalView | the daily goals inside Settings |
| ARMeasureView | inside Cook with AR |
| HeadsetPanelView | "Send to headset" inside Cook with AR |
