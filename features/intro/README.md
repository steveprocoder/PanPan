# Intro

**Purpose.** First-run setup in five steps: welcome, your kitchen, your macros, your recipes, all set. It fills the kitchen, the daily goals and the first saved recipes through the features that own them, so it is built last.

## Screens

The five screens of the prototype's `Intro.dc.html` (IntroView, one step each). See `SCREEN-MAP.md`.

## Diagram classes

IntroController «C» · IntroView «V». The controller uses InventoryController, MacroController, RecipeController and ReelImportController through those features' `index.js`, and LocalRepository to mark setup as done (`introSeen` on UserProfile).

## Public API (`index.js`)

- `routes`: empty until Phase 7
- `collections`: none

## Collections owned

None.

## Events

None yet.

## Mocks

`IntroController.scanPlace` is a mock when built: it returns canned finds for each place, as in the prototype.

## How to add a datapoint

Intro owns no entity model. Whether setup has been done is `introSeen` in `shared/user/schema/user-profile.schema.js`.

## Status

Every class is a stub (diagram V4). Built in Phase 7, after the features it sets up.
