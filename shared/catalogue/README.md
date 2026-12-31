# Catalogue (shared)

**Purpose.** Every food PanPan knows: its family (Chicken), the items you buy (breast, diced), how each is measured, how long it keeps and where it usually goes. Also converts amounts and searches food by name.

## Diagram classes

FoodFamily, FoodItem, FoodCatalogue, UnitConversionService, FoodMatchingService «M».

## How to use it

Import a class straight from its file; `shared/` has no `index.js`. `LocalRepository.loadCatalogue()` gives the FoodCatalogue with every family and its items, and `loadInventory()` puts it on the store.

`services/food-text.js` says how amounts and dates read ("1½", "250 g", "Use by Fri"), for the kitchen and the macros.

## Collections owned

`foodFamilies` and `foodItems`, registered in `shared/collections.js`. `mealPrepFamilies` and `mealPrepItems` are the person's own: the same models, for the tubs they cooked. They start empty and have no seed file.

- Ids are readable: `fam-chicken`, `item-chicken-breast`, and `item-milk` for a family with one item.
- The prototype turns every Fridge and Cupboard icon without a family into a one-item family. Here they are ordinary seed rows, so the catalogue doesn't depend on the icons file.

## Search

`FoodCatalogue.search(text)` ports the prototype's `suggestFoods`: exact names first, then starts with, then contains, then near misses (typos and plurals). It returns FoodItems, best first, with no limit: the screen slices the list.

- A family's name, or its icon's name (beef is found as "steak"), gives the family's first item.
- A family with several items is also searched by each item's name ("penne").
- A family with one item is found by its family name only.
- Meal prep is never found, as in the prototype.

## Matching printed names

`FoodMatchingService` (built in Phase 3) matches what a receipt prints to a FoodItem. `matchLine(line)` looks up learned corrections, then `findByAlias`, then scores each word (exact 1, search hit 0.8, garbled by missing vowels 0.55) and sets the line's `confidence`; under 0.75 is unsure. `normaliseName` expands shop abbreviations (CHKN → chicken). `findIngredientCandidates(text)` gives the best 4 items for typed text. `learnCorrection` is kept for the session only; saving it would need a new collection (a V4 candidate). To list every item it makes 26 one-letter `search` calls, because FoodCatalogue has no list operation (also a V4 candidate).

## Events

None.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/food-family.schema.js` or `schema/food-item.schema.js`, and values in the seed file if you want them.

## Status

Phase 3: everything works, FoodMatchingService included.
