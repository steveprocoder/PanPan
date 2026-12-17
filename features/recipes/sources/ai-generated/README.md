# AI generated (recipe source)

**Purpose.** "Make something up": a recipe generated from the foods you picked (or the food going off soonest), your cookware and your diet.

## Screens

Recipe ideas (the "Make something up" button), then Recipe.

## Diagram classes

None of its own. It uses AIRecipeService from the master's `core/`.

## Plug-in object (`source.js`)

`id: 'ai-generated'`, `icon: 'cooking'`; until Phase 7 `isAvailable()` gives `false`, `listRecipes()` nothing and `getRecipe()` `null`, so the app carries on without it.

## Collections owned

None.

## Events

None yet.

## Mocks

AIRecipeService is MOCK when built: it returns a canned recipe like the prototype.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`.

## Status

Not built (Phase 7). The source is registered and says it isn't available.
