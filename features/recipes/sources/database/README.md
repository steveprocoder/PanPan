# Database (recipe source)

**Purpose.** The app's recipe database. RecipeDatabase asks one source for its recipes: the backend's database, which everyone shares, or sample data when there is no backend. Both hold the prototype's nine.

## Screens

Feeds Recipe ideas, Recipe and Saved (views in the master's `core/`).

## Diagram classes

RecipeDatabase «M».

## Plug-in object (`source.js`)

`id: 'database'`, `icon: 'list'`; `listRecipes` gives the recipes the filter lets through. All three functions go to RecipeDatabase.

## Files

| File | What it is |
|---|---|
| `services/RecipeDatabase.js` | «M» diagram class: turns the source's rows into Recipe models, with their ingredients and steps |
| `services/recipe-source-contract.js` | what every source of recipe data provides, and `check(source)` |
| `services/recipe-config.js` | the switch: `RECIPE_SOURCE` |
| `services/DatabaseRecipeSource.js` | the source with the backend: `GET /api/recipes` |
| `services/SampleRecipeSource.js` | the source without it |
| `data/recipes-sample.js` | the nine recipes. After a change run `node tools/export-seeds.mjs`, which passes them to the backend |

## How to add another recipe source

1. Add a file beside `SampleRecipeSource.js` with `sourceName` and async `getAllRecipes()`, `getRecipe(recipeId)` and `isAvailable()`, as `recipe-source-contract.js` says.
2. Add it to `SOURCES` in `RecipeDatabase.js`.
3. Put its name in `recipe-config.js`.

The new file turns the source's foods and cookware into the app's own ids. An ingredient it can't weigh gets `gramsKnown: false`, never a guess.

## Collections owned

None. Its recipes stay in the source; saving one puts a copy in the master's `recipes` collection.

## Events

None.

## Mocks

None: the recipes are sample data, not a mock. `?recipes=offline` makes the source unreachable, to try that case.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`. Values for the sample recipes go in `data/recipes-sample.js`.

## Status

Phase 5: built, on the backend's database or sample data. No screen adds a recipe for everyone yet.
