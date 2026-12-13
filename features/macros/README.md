# Macros

**Purpose.** Calories, protein, carbs and fat: what you ate today and this week against your daily goals. Log a food, a recipe portion or a cooked meal (the portion eaten, never the batch cooked). Missing quantities or nutrition data make a total incomplete, not zero.

## Screens

My Macros (MacroDashboardView, MealLogView) · Food macros (MealLogView) · daily goals inside Settings (MacroGoalView). See `SCREEN-MAP.md`.

## Diagram classes

MacroValues, MacroGoal, MealLogEntry, NutritionLog, DailyMacroSummary, NutritionProfile, MacroEstimate, NutritionService, NutritionDatabase «M» · MacroController «C» · MacroDashboardView, MealLogView, MacroGoalView «V».

## Public API (`index.js`)

- `routes`: empty until Phase 6
- `collections`: empty until seed data is ported

## Collections owned

`macroValues`, `macroGoals`, `mealLogEntries`, `nutritionLogs`, `dailyMacroSummaries`, `nutritionProfiles`, `macroEstimates`. No seed files yet (Phase 6 ports `MACRO_100`, `GOALS` and `seedLog`).

## Events

None yet.

## Mocks

None marked in ARCHITECTURE.md. The prototype's `MOCKS` lists "Food database values", which NutritionDatabase will stand in for (see the Phase 0 report).

## How to add a datapoint

Add one line to the model's schema (for example `schema/meal-log-entry.schema.js`).

## Status

Phase 0: every class is a stub.
