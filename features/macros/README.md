# Macros

**Purpose.** Calories, protein, carbs and fat: what you ate today and this week against your daily goals. Log a food, a recipe portion or a cooked meal (the portion eaten, never the batch cooked). Missing quantities or nutrition data make a total incomplete, not zero.

## Screens

My Macros (route `macros`: MacroDashboardView, with MealLogView inside it for adding food and the eaten list) · the daily goals inside Settings (MacroGoalView). Food macros is in `ocr/scanners/nutrition-label`, Meal done in `cooking/modes/phone`. See `SCREEN-MAP.md`.

## Diagram classes

MacroValues, MacroGoal, MealLogEntry, NutritionLog, DailyMacroSummary, NutritionProfile, MacroEstimate, NutritionService, NutritionDatabase «M» · MacroController «C» · MacroDashboardView, MealLogView, MacroGoalView «V».

## Public API (`index.js`)

- `NutritionService`: `forFood(item, grams)` and the recipe methods give a MacroEstimate
- `MacroController`: for logging and previews from other features (Home, Recipe, Meal done, the label scanner)
- `MacroGoalView`: the daily goals, inside Settings
- `NutritionDatabase`: `new NutritionDatabase(null, { own: false })` gives only what the database says ("Use database values")
- `ownNutrition`, `portionOf`, `portionMacros`, `usualPortion`, `macroTag`: one portion of a food, and the calorie tag
- `totalsScene`, `estimateText`, `portionsText`, `roundMacros`, `loggedWords`, `foodEntry`, `showLogMessage`: how macros read, and the message after logging
- `StepRow`, `keepFocus`: a row with − and +, and drawing it again without losing the focus
- `NutritionProfile`: the label scanner makes one from a nutrition label
- `start()`: fetches the nutrition values when they come from the database (`core/app.js` waits for it), then follows the plate
- `sharedSeeds`: the values, for `tools/export-seeds.mjs`
- `routes`: `macros`
- `collections`: `macroGoals`, `nutritionLogs`, `mealLogEntries`

Nearly every feature imports this file, so nothing in macros imports another feature: that would make a circle.

## Collections owned

`macroGoals`, `nutritionLogs` and `mealLogEntries`, with the prototype's `GOALS` and `seedLog` as seeds, for the demo and the test account. A new account has none: `loadMacroGoal` and `loadNutritionLog` give null, the goals are then `services/default-goals.js`, and the log starts with its first entry. MacroValues, MacroEstimate and DailyMacroSummary are never saved by themselves, and NutritionProfile comes from the nutrition source.

## Nutrition source

NutritionDatabase asks one source, named in `services/nutrition-config.js`. With the backend that is `database` (the values below, fetched once by `start()`), otherwise `sample`: `data/nutrition-sample.js` holds values per 100 g for every seeded food, found by `profileId`. They were worked out once in the prototype's order: `MACRO_100` for the item, then for its family, then `MACRO_TYPE` for its food type, then 100 kcal, 3 g protein, 15 g carbs and 3 g fat. To add a real source, follow `services/nutrition-source-contract.js` (ARCHITECTURE.md section 4).

## Events

| Event | Payload | When |
|---|---|---|
| `macros:changed` | `{}` | the log or the goals were saved. Home and My Macros show it |

Listens to `inventory:food-eaten` and `inventory:undone` all the time (`services/plate-listener.js`), and to `ocr:label-read` in `food` mode while My Macros is open. `macros:numbers-changed` comes from the label scanner, which saves a food's own numbers.

## How it works

- **An entry stands on its own.** It keeps its name, amount and macros, so a recipe that is gone is never looked up again. `portionAmount` is how many portions, `portionUnit` what one is. Its macros are kept unrounded, and scale when the amount is changed; rows and totals add up the rounded numbers, as the prototype does.
- **The log changes in turn** (`services/current-log.js`): quick taps can't overwrite each other.
- **The plate.** An entry from the plate has the id `meal-<transactionId>`, so Undo finds it, also after a reload.
- **Cooked meals.** An entry keeps its `sessionId`, so a cooked meal is logged once.
- **Unknown values** make an entry and its day incomplete, never zero. The screens then say "Some values are missing, so the real total is higher."
- **Macro tracking off** (Settings): nothing is logged, previews give null, and no screen shows macros.
- **`mealType`** is worked out from the time of day and shown nowhere.

## Mocks

None. The nutrition values are sample data, not a mock. Values from a mock label scan carry the "Mock" chip.

## How to add a datapoint

Add one line to the model's schema (for example `schema/meal-log-entry.schema.js`).

## Status

Built: the nutrition seam in Phase 2, everything else in Phase 6. Left out because V4 has no operation for them: keeping leftovers as meal prep, and saving a food's own numbers (they last until the app reloads).
