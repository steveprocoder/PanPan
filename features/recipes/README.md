# Recipes (master: sources)

**Purpose.** Recipe ideas ranked by what you have and what is going off soon, the recipe page (scale servings, see what you have and what you are short of, swap ingredients, cookware), and saved recipes. Recipes come from **source** plug-ins: the app's database, AI generated recipes and recipes imported from short videos.

## Screens

What Do I Cook?, Recipe ideas, Saved (RecipeSuggestionView) · Recipe (RecipeDetailView) · the upload card on Saved and Check recipe (ReelImportView, source `reel-import`). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | Recipe, RecipeIngredient, RecipeStep, RecipeMatch, IngredientAvailability, RecipeFilter, RecipeRankingService, AIRecipeService «M» · RecipeController «C» · RecipeSuggestionView, RecipeDetailView «V» |
| `sources/database/` | RecipeDatabase «M» |
| `sources/ai-generated/` | none of its own (uses AIRecipeService from `core/`) |
| `sources/reel-import/` | ReelImport, VideoEvidence, TranscriptionService «M» · ReelImportController «C» · ReelImportView «V» |

## Public API (`index.js`)

- `sources`: the checked source plug-ins (`database`, `ai-generated`, `reel-import`)
- `routes`: `cook` (What Do I Cook?), `recipes` (Recipe ideas), `saved`, and `recipe` (params `{ recipeId }`). The first three share RecipeSuggestionView, each with its own `{ screen }`
- `collections`: `recipes`, `recipeIngredients`, `recipeSteps`
- `heroIcons`, `iconOf`, `ingredientAmount`, `timeText`: for cooking, which shows a recipe the way its page does

## Collections owned

`recipes`, `recipeIngredients`, `recipeSteps` (core), each with a seed file in `core/data/`: the two recipes the prototype starts with saved. `reelImports` and `videoEvidence` (reel-import) come in Phase 7.

These collections hold **saved recipes** only, each a full copy, so a saved recipe still opens when the recipe source can't be reached. All other recipes come from the sources. Taking the heart off keeps the copy with `saved: false`.

`recipeMatches`, `ingredientAvailabilities` and `recipeFilters` are not collections: a match is worked out from the kitchen each time, and the filter lasts for the session (`core/services/recipe-session.js`).

## Events

| Event | Payload | When |
|---|---|---|
| `recipes:saved` | `{ recipeId, saved }` | the heart was turned on or off, and saved |

Open recipe screens load again on `inventory:changed` and `recipes:saved`. What Do I Cook? also follows `inventory:picks-changed`, and the Recipe page `shopping:changed`.

## How ranking works

`RecipeRankingService` checks every recipe against the whole kitchen, not only the picks, and gives it a score. The highest comes first, and equal scores keep the source's order.

| Part | Points |
|---|---|
| `scoreExpiryPriority` | 10 for each ingredient whose food is picked, and 2 for each that would use food going off |
| 10 × `scoreAvailability` | the share of its ingredients there is enough of, from 0 to 10 points |
| cookware | −15 for each thing it needs that you don't own |

**Example, from the seeds:** Banana pancakes with banana picked. 10 for the pick, 4 for two foods going off, 7.5 for 3 of 4 ingredients (no honey), and −15 for the blender you don't own. That is 6.5.

- **What an ingredient can use** is `poolFor` (inventory): its own item's batches that haven't expired, soonest first. With none of those, the rest of its family stands in.
- **Enough** is 98% of what is needed, because weights per piece are rough.
- **An ingredient with no known weight** is `UNVERIFIED`: it never counts as there, and never goes on the shopping list by itself.
- **Order of calls:** `scoreAvailability`, `scoreExpiryPriority`, `maxServings` and `findSubstitutes` use the kitchen of the last `rank()` or `matchRecipe()`, and throw before the first one.
- **Recipe ideas** shows the best three that fit the time chips, which count the whole time (preparing and cooking). When none of them has everything it calls `showClosestMatches`.

## How it works

- **Picks** are inventory's `cookPicks`, shared by the kitchen, What Do I Cook? and Use soon. Clear filters keeps them.
- **The Recipe page** works everything out again when the servings, the kitchen or the list change. Its words come from `core/services/recipe-scenes.js`.
- **Add missing** calls `ShoppingListController.addMissingIngredients(match)`. Scan receipt does that first, then opens the scan, so the receipt holds the missing food.
- **Cooking** opens `cookhow` with `{ recipe, servings }`.
- **No source can be reached:** the saved recipes are ranked, under "Showing your saved recipes". Try it with `?recipes=offline`.

## Mocks

None so far; the recipes are sample data (`sources/database/README.md`). AIRecipeService ("Make something up") and TranscriptionService ("Video import", "Shared from TikTok") will be MOCK (Phase 7).

## How to add a datapoint

Add one line to the model's schema (for example `core/schema/recipe.schema.js`). Optionally add values in the sample data and the seed files; rows without it get the `default`.

## How to add a source

1. Copy `_template/` to `sources/<id>/`.
2. Fill `source.js`: every field in `core/source-contract.js` (`id`, `icon`, `isAvailable()`, `listRecipes(filter)`, `getRecipe(id)`). The last three are async.
3. Add one import line to `core/sources.js` and the source's name to its list.

Never put source-specific code in `core/`.

## Status

Phase 5: What Do I Cook?, Recipe ideas, Saved and the Recipe page are built, on the `database` source.

| Still to come | Phase |
|---|---|
| `RecipeDetailView.showMacrosPerServing` | 6 |
| "Make something up": `generateAIRecipe`, AIRecipeService, `showAIUnavailableMessage`, the `ai-generated` source | 7 |
| The upload card on Saved and Check recipe: the `reel-import` source | 7 |

Left out because V4 has nothing for them: the meal and diet chips, and Just bought. `swapIngredient` works, but no screen has a button for it.
