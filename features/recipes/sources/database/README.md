# Database (recipe source)

**Purpose.** The app's own recipe collection, the recipes ported from the prototype.

## Screens

Feeds Recipe ideas, Recipe and Saved (views in the master's `core/`).

## Diagram classes

RecipeDatabase «M».

## Plug-in object (`source.js`)

`id: 'database'`, `icon: 'list'`; `isAvailable`, `listRecipes` and `getRecipe` are stubs until Phase 5.

## Collections owned

None of its own; recipes live in the master's `recipes` collection.

## Events

None yet.

## Mocks

None.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`.

## Status

Phase 0: stubs.
