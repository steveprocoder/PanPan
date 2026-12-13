# Home

**Purpose.** The start screen: the main buttons (kitchen, shopping, cook, macros), a small strip with food to use soon, a shared recipe and today's calories, and the speech bubble that opens an active shopping list.

## Screens

Home (HomeView). See `SCREEN-MAP.md`.

## Diagram classes

HomeView «V». It has no controller of its own: it uses ExpiryController (expiring items), ReelImportController (video import) and MacroController (daily macros) through those features' `index.js`.

## Public API (`index.js`)

- `routes`: empty until Phase 1
- `collections`: none

## Collections owned

None.

## Events

None yet.

## Mocks

The "From TikTok" shortcut is a mock share ("Shared from TikTok" in the prototype's `MOCKS`), built with reel import in Phase 7.

## How to add a datapoint

Home owns no entity model.

## Status

Phase 0: HomeView is a stub.
