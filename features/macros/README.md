# Macros

**Purpose.** Calories, protein, carbs and fat: what you ate today and this week against your daily goals. Log a food, a recipe portion or a cooked meal (the portion eaten, never the batch cooked). Missing quantities or nutrition data make a total incomplete, not zero.

## Screens

My Macros (MacroDashboardView, MealLogView) · Food macros (MealLogView) · daily goals inside Settings (MacroGoalView). See `SCREEN-MAP.md`.

## Diagram classes

MacroValues, MacroGoal, MealLogEntry, NutritionLog, DailyMacroSummary, NutritionProfile, MacroEstimate, NutritionService, NutritionDatabase «M» · MacroController «C» · MacroDashboardView, MealLogView, MacroGoalView «V».

## Public API (`index.js`)

- `NutritionService`: `forFood(item, grams)` gives a MacroEstimate (its other methods come in Phase 6)
- `NutritionProfile`: the label scanner makes one from a nutrition label
- `start()`: fetches the nutrition values when they come from the database; `core/app.js` waits for it
- `sharedSeeds`: the values, for `tools/export-seeds.mjs`
- `routes`: empty until Phase 6
- `collections`: empty until Phase 6

## Collections owned

`macroValues`, `macroGoals`, `mealLogEntries`, `nutritionLogs`, `dailyMacroSummaries`, `nutritionProfiles`, `macroEstimates`. No seed files yet (Phase 6 ports `GOALS` and `seedLog`). `nutritionProfiles` never gets one: profiles come from the nutrition source.

## Nutrition source

NutritionDatabase asks one source, named in `services/nutrition-config.js`. With the backend that is `database` (the values below, fetched once by `start()`), otherwise `sample`: `data/nutrition-sample.js` holds values per 100 g for every seeded food, found by `profileId`. They were worked out once in the prototype's order: `MACRO_100` for the item, then for its family, then `MACRO_TYPE` for its food type, then 100 kcal, 3 g protein, 15 g carbs and 3 g fat. To add a real source, follow `services/nutrition-source-contract.js` (ARCHITECTURE.md section 4).

## Events

None yet. Phase 6 listens for `inventory:food-eaten` and `inventory:undone`, and for `ocr:label-read` (a nutrition label was scanned for a food or a packaged food).

## Mocks

None. The nutrition values are sample data, not a mock.

## How to add a datapoint

Add one line to the model's schema (for example `schema/meal-log-entry.schema.js`).

## Status

Phase 2 built the nutrition seam for the food card: MacroValues, NutritionProfile, MacroEstimate, NutritionDatabase and `NutritionService.forFood`. Everything else is a stub until Phase 6.
