# Public (recipe source)

**Purpose.** The recipes other people made and set to public.

## Screens

Everyone on Saved, Recipe ideas and Recipe (views in the master's `core/`).

## Diagram classes

None: V4 has nothing for sharing recipes (a change for the team to agree).

## Plug-in object (`source.js`)

`id: 'public'`, `icon: 'share'`. Not available in the demo, which has no accounts.

## Files

| File | What it does |
|---|---|
| `services/PublicRecipes.js` | asks the backend (`GET /api/public-recipes`), at most once a minute, and leaves out a recipe with a field of the wrong kind |
| `tests/PublicRecipes.test.js` | tests |

The rules for what is public are in `backend/README.md`.

## Collections owned

None. A heart puts a copy in the master's `recipes` collection.

## Events

None.

## Mocks

None.

## How to add a datapoint

Recipe fields are in `../../core/schema/recipe.schema.js`. The backend passes on every field.

## Status

Built. Nobody can report a recipe yet (`backend/README.md` says how to take one down).
