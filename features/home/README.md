# Home

**Purpose.** The start screen: the main buttons (kitchen, shopping, cook, macros), a small strip with food to use soon, a shared recipe and today's calories, and the speech bubble that opens an active shopping list.

## Screens

Home (HomeView). See `SCREEN-MAP.md`.

## Diagram classes

HomeView «V». It has no controller of its own: it uses ExpiryController (expiring items), ReelImportController (video import) and MacroController (daily macros) through those features' `index.js`.

## Public API (`index.js`)

- `routes`: `[{ name: 'home', view: HomeView }]`. Home has no controller; `core/app.js` opens it after loading the seeds
- `collections`: none

## How it works

- **Navigation.** Five PrimaryButtons, in the prototype's order: My Kitchen (`kitchen`), What Do I Cook? (`cook`), Shopping Day (`shopping`), My Macros (`macros`), My Inventory (`inventory`), plus the settings button (`settings`). Each calls `router.go(key)` if that screen is registered; otherwise it logs `Not built yet: <key>` with `console.info`. The keys are the prototype's screen keys (SCREEN-MAP.md).
- **Sizes**, worked out from the phone's height as in the prototype: button height `min(96, round(phoneHeight × 0.085))` (0.105 when macro tracking is off and there are four buttons), logo `round(buttonHeight × 1.5)`, icons `round(buttonHeight × 0.36)`, label `buttonHeight × --home-btn-type` (0.24). HomeView sets `--pp-home-btn-h` and the logo height; everything else is a class in `screens.css` (Home block). It recalculates when the window resizes.
- **The chip strip** (`.pp-home-strip`) is empty and hidden until its chips are built: use soon (Phase 4), today's calories (Phase 6), From TikTok (Phase 7). The list bubble by the logo comes with the shopping list (Phase 4).
- **No controller.** If the team adds a HomeController to the diagram, `#open()` (navigation) and `#macrosOn` (from the user profile) move into it.

## Collections owned

None.

## Events

None yet.

## Mocks

The "From TikTok" shortcut is a mock share ("Shared from TikTok" in the prototype's `MOCKS`), built with reel import in Phase 7.

## How to add a datapoint

Home owns no entity model.

## Status

Phase 1: Home is built: `render` and `showNavigation`. `showExpiringItems`, `showActiveListIndicator`, `showMacroSummary` and `showImportShortcut` are stubs until Phases 4 to 7. The Macros button always shows for now (the prototype's default, macro tracking on); hiding it when tracking is off comes once Home reads the user profile through a controller.
