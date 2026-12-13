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
- `routes`: empty until Phase 5
- `collections`: empty until seed data is ported

## Collections owned

`recipes`, `recipeIngredients`, `recipeSteps`, `recipeMatches`, `ingredientAvailabilities`, `recipeFilters` (core) · `reelImports`, `videoEvidence` (reel-import). No seed files yet (Phase 5 ports `RECIPE_DATA` and `RECIPE_INFO`).

## Events

None yet.

## Mocks

AIRecipeService ("Make something up") and TranscriptionService ("Video import", "Shared from TikTok") are MOCK when built (Phase 7).

## How to add a datapoint

Add one line to the model's schema (for example `core/schema/recipe.schema.js`).

## How to add a source

1. Copy `_template/` to `sources/<id>/`.
2. Fill `source.js`: every field in `core/source-contract.js` (`id`, `icon`, `isAvailable()`, `listRecipes(filter)`, `getRecipe(id)`).
3. Add one import line to `core/sources.js` and the source's name to its list.

Never put source-specific code in `core/`.

## Status

Phase 0: every class is a stub. The contract and registry work; all three sources are registered.
