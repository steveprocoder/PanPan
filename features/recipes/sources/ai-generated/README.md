# AI generated (recipe source)

**Purpose.** The recipes "Make something up" made this session, so they open on the Recipe page like any other.

## Screens

Recipe ideas (the "Make something up" button), then Recipe.

## Diagram classes

None of its own. AIRecipeService in the master's `core/` makes the recipes, and `core/services/recipe-session.js` holds them.

## Plug-in object (`source.js`)

| Field | What it gives |
|---|---|
| `id`, `icon` | `'ai-generated'`, `'cooking'` |
| `isAvailable()` | `true` once there is a made-up recipe, so "Showing your saved recipes" still works offline |
| `listRecipes(filter)` | only the ones that were opened and pass the filter: the others weren't wanted |
| `getRecipe(id)` | any of them, or `null` |

It gives copies, so a heart on the Recipe page doesn't change the one kept here.

## Collections owned

None. The heart saves a full copy in the master's `recipes`, with `sourceType: 'generated'`.

## Events

None.

## Mocks

In the demo the recipes are canned (`core/services/mock-ideas.js`). With an account Gemini writes them.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`.

## Status

Built (Phase 7).
