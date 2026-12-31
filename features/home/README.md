# Home

**Purpose.** The start screen: the main buttons, a small strip with food to use soon (later also a shared recipe and today's calories), and the bubble that opens a shopping list in progress.

## Screens

Home (HomeView). See `SCREEN-MAP.md`.

## Diagram classes

HomeController «C» · HomeView «V». The controller gathers the food to use soon, the shopping list count, today's macros and the video import shortcut from ExpiryController, ShoppingListController, MacroController and ReelImportController, through those features' `index.js`.

## Public API (`index.js`)

- `routes`: `home` (HomeView with HomeController). `core/app.js` opens it after loading the seeds
- `collections`: none

## How it works

- **Navigation.** Five PrimaryButtons, in the prototype's order: My Kitchen (`kitchen`), What Do I Cook? (`cook`), Shopping Day (`shopping`), My Macros (`macros`), My Inventory (`inventory`), plus the settings button (`settings`). Each calls `router.go(key)` if that screen is registered; otherwise it logs `Not built yet: <key>` with `console.info`. The keys are the prototype's screen keys (SCREEN-MAP.md).
- **Sizes**, worked out from the phone's height as in the prototype: button height `min(96, round(phoneHeight × 0.085))` (0.105 when macro tracking is off and there are four buttons), logo `round(buttonHeight × 1.5)`, icons `round(buttonHeight × 0.36)`, label `buttonHeight × --home-btn-type` (0.24). HomeView sets `--pp-home-btn-h` and the logo height; everything else is a class in `screens.css` (Home block). It recalculates when the window resizes.
- **The summary.** `HomeController.refreshSummary()` gathers the food to use soon (`ExpiryController.checkInventory`), the list (`ShoppingListController.loadList`), today's macros (`MacroController.loadDay` and `loadGoal`) and the profile. It runs as Home opens, when Home is back on top, and on the events below while Home is on top.
- **The alert.** Asking for the food to use soon also sends the alert about it when some of it is new, so the banner comes as the app opens, and again on the way back to Home when there is more food (`features/expiry/README.md`).
- **The use-soon chip** (in `.pp-home-strip`, hidden when empty): up to 3 foods and the count; opens `expiring`. From TikTok (Phase 7) joins it.
- **Today's calories** come first in that strip: "330 / 2000" and a small meter, `tomato` when over. They open `macros`, and hide when macro tracking is off.
- **The list bubble** by the logo: only while a list is active and has entries; its label says how much is left to buy. It opens `list`.
- **My Macros** hides when macro tracking is off in Settings.

## Collections owned

None.

## Events

Emits none. While it is on top it refreshes on `inventory:changed`, `shopping:changed`, `macros:changed` and `settings:changed`, and stops listening when it closes.

## Mocks

The prototype's "From TikTok" shortcut, a mock share, isn't built: sharing is real now (`shared/phone/README.md`).

## How to add a datapoint

Home owns no entity model.

## Status

Phase 4: HomeController, with the use-soon chip, the list bubble and the macros preference. Phase 6: `showMacroSummary`. Still a stub in HomeView: `showImportShortcut` (Phase 7).
