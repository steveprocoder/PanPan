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
- `localTime`: a date and time as the food log holds it, which "Make something up" sends to the backend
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

NutritionDatabase asks one source, named in `services/nutrition-config.js`. With the backend that is `database` (the values below, fetched once by `start()`), otherwise `usda`. Both hold the same values per 100 g, found by `profileId`:

- **180 foods have USDA's values.** `data/usda-foods.js` says which USDA food each one is, and `tools/import-usda.mjs` writes `data/nutrition-usda.js` from the download. They are SR Legacy foods, because each of those has all four values. PanPan weighs food as you buy it, so meat, pasta and rice are raw or dry.
- **12 foods keep PanPan's estimate** in `data/nutrition-sample.js`, because USDA has no fair match: UK products such as back bacon and halloumi, a dish, and a whole chicken weighed with its bones. That file still holds the prototype's estimate for every food (`SampleNutritionSource`).
- **Carbs are without fibre**, as on UK labels, so a scanned label and the database mean the same thing. USDA's own number includes it. Prawns and coconut milk have no fibre value, so nothing is taken off.
- A profile's `dataSource` says where its values come from (`USDA SR Legacy 171077` or `PanPan estimate`). No screen shows it.

**Import again, or add a food.** Download the full CSV release from fdc.nal.usda.gov into the project folder (git ignores `FoodData_Central_csv_*/`). For a new food, add its line to `data/usda-foods.js`, or to `data/nutrition-sample.js` when USDA has no fair match. Then run:

1. `node tools/import-usda.mjs FoodData_Central_csv_2026-10-29`. It stops and writes nothing when a food or a value is missing, and prints the foods whose calories moved a lot.
2. `node tools/export-seeds.mjs`, so the backend gets the same values the next time it starts.

Another source follows `services/nutrition-source-contract.js` (ARCHITECTURE.md section 4).

**Credit.** U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2026-10-29 release. fdc.nal.usda.gov.

## Events

| Event | Payload | When |
|---|---|---|
| `macros:changed` | `{}` | the log or the goals were saved. Home and My Macros show it |

Listens to `inventory:food-eaten` and `inventory:undone` all the time (`services/plate-listener.js`), and to `ocr:label-read` in `food` mode while My Macros is open. `macros:numbers-changed` comes from the label scanner, which saves a food's own numbers.

## How it works

- **An entry stands on its own.** It keeps its name, amount and macros, so a recipe that is gone is never looked up again. `portionAmount` is how many portions, `portionUnit` what one is. Its macros are kept unrounded, and scale when the amount is changed; rows and totals add up the rounded numbers, as the prototype does.
- **The log changes in turn** (`services/current-log.js`): quick taps can't overwrite each other.
- **Typed numbers** (`services/about-to-add.js`): "1,500" is 1500 and "210,5" is 210.5. Add to today stays off for anything that isn't a number, or is over 10,000 kcal or 1,000 g. What was typed stays if it couldn't be saved.
- **The plate.** An entry from the plate has the id `meal-<transactionId>`, so Undo finds it, also after a reload.
- **Cooked meals.** An entry keeps its `sessionId`, so a cooked meal is logged once.
- **Unknown values** make an entry and its day incomplete, never zero. The screens then say "Some values are missing, so the real total is higher."
- **Macro tracking off** (Settings): nothing is logged, previews give null, and no screen shows macros.
- **`mealType`** is worked out from the time of day and shown nowhere.

## Mocks

None. The nutrition values are USDA's, or an estimate for 12 foods, and never a mock. Values from a mock label scan carry the "Mock" chip.

## How to add a datapoint

Add one line to the model's schema (for example `schema/meal-log-entry.schema.js`).

## Status

Built: the nutrition seam in Phase 2, everything else in Phase 6. Left out because V4 has no operation for it: saving a food's own numbers (they last until the app reloads). A meal prep tub's macros are saved in `mealPrepProfiles`, made by `mealProfile` when it is cooked; when the recipe had a food with unknown macros, they stay incomplete.
