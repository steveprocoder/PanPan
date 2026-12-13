# AI generated (recipe source)

**Purpose.** "Make something up": a recipe generated from the foods you picked (or the food going off soonest), your cookware and your diet.

## Screens

Recipe ideas (the "Make something up" button), then Recipe.

## Diagram classes

None of its own. It uses AIRecipeService from the master's `core/`.

## Plug-in object (`source.js`)

`id: 'ai-generated'`, `icon: 'cooking'`; `isAvailable`, `listRecipes` and `getRecipe` are stubs until Phase 7.

## Collections owned

None.

## Events

None yet.

## Mocks

AIRecipeService is MOCK when built: it returns a canned recipe like the prototype.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`.

## Status

Phase 0: stubs.
