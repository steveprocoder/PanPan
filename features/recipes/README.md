# Recipes (master: sources)

**Purpose.** Recipe ideas ranked by what you have and what is going off soon, the recipe page (scale servings, see what you have and what you are short of, swap ingredients, cookware), and saved recipes. People can also make their own, and let everyone see them. Recipes come from **source** plug-ins: the app's database, other people's public recipes, AI generated recipes and recipes imported from links.

## Screens

What Do I Cook?, Recipe ideas, Saved (RecipeSuggestionView) · Recipe (RecipeDetailView) · Check recipe (ReelImportView, source `reel-import`), for every recipe a person makes. See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | Recipe, RecipeIngredient, RecipeStep, RecipeMatch, IngredientAvailability, RecipeFilter, RecipeRankingService, AIRecipeService «M» · RecipeController «C» · RecipeSuggestionView, RecipeDetailView «V» |
| `sources/database/` | RecipeDatabase «M» |
| `sources/ai-generated/` | none of its own (uses AIRecipeService from `core/`) |
| `sources/public/` | none of its own |
| `sources/reel-import/` | ReelImport, VideoEvidence, TranscriptionService «M» · ReelImportController «C» · ReelImportView «V» |

## Public API (`index.js`)

- `sources`: the checked source plug-ins (`database`, `ai-generated`, `reel-import`, `public`)
- `routes`: `cook` (What Do I Cook?), `recipes` (Recipe ideas), `saved`, `recipe` (params `{ recipeId }`) and `draft` (Check recipe; its params are in ReelImportController). The first three share RecipeSuggestionView, each with its own `{ screen }`
- `collections`: `recipes`, `recipeIngredients`, `recipeSteps`
- `heroIcons`, `iconOf`, `ingredientAmount`, `timeText`: for cooking, which shows a recipe the way its page does

## Collections owned

`recipes`, `recipeIngredients`, `recipeSteps` (core), each with a seed file in `core/data/`: the two recipes the prototype starts with saved. `reelImports` and `videoEvidence` (reel-import) come in Phase 7.

These collections hold **saved recipes**, each a full copy, and the ones the person made (below), so a saved recipe still opens when the recipe source can't be reached. All other recipes come from the sources. Taking the heart off keeps the copy with `saved: false`.

`recipeMatches`, `ingredientAvailabilities` and `recipeFilters` are not collections: a match is worked out from the kitchen each time, and the filter lasts for the session (`core/services/recipe-session.js`).

## Events

| Event | Payload | When |
|---|---|---|
| `recipes:saved` | `{ recipeId, saved }` | the heart was turned on or off, and saved; or one of your own was saved (`true`) or deleted (`false`) |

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
- **An ingredient with no known weight** counts as there if the kitchen has any of it. With none it is `MISSING`, and Add missing puts one pack on the list. Only an ingredient that isn't in the food catalogue is `UNVERIFIED`.
- **Order of calls:** `scoreAvailability`, `scoreExpiryPriority`, `maxServings` and `findSubstitutes` use the kitchen of the last `rank()` or `matchRecipe()`, and throw before the first one.
- **Recipe ideas** shows the best three that fit the time chips, which count the whole time (preparing and cooking). When none of them has everything it calls `showClosestMatches`.

## How it works

- **Picks** are inventory's `cookPicks`, shared by the kitchen, What Do I Cook? and Use soon. Clear filters keeps them.
- **The Recipe page** works everything out again when the servings, the kitchen or the list change. Its words come from `core/services/recipe-scenes.js`.
- **Add missing** calls `ShoppingListController.addMissingIngredients(match)`. Scan receipt does that first, then opens the scan, so the receipt holds the missing food.
- **Cooking** opens `cookhow` with `{ recipe, servings }`.
- **No source can be reached:** the saved recipes are ranked, under "Showing your saved recipes". Try it with `?recipes=offline`.

## Your own recipes

- **Recipes** (the `saved` route, opened with "Browse recipes" on What Do I Cook?) has three tabs: Everyone (people's public recipes, then PanPan's), Saved (with a heart) and Mine. It opens on Everyone. "Add a recipe" drops down the ways to add one: write it, or paste the link of a video, post or website.
- **"What have I got ingredients for?"**, under the tabs, works on whichever tab is open and is off when the screen opens. On (mint), it leaves only the tab's finished recipes with enough of every ingredient (`isFullyAvailable`), ranked by RecipeRankingService with an empty RecipeFilter: food going off first, picked foods don't count, and a recipe that needs cookware you don't own comes lower, with its dashed chip. With none ready it shows the best three and "Nothing you have everything for. These are closest."; with no recipes on the tab, the tab's own words. It follows the kitchen.
- **Mock ones** for the backend's test account and Mia are in `core/data/mock-recipes.js`; run `node tools/export-seeds.mjs` after changing them.
- **Stored** through `LocalRepository.saveRecipe` like a saved recipe, with `saved` and `isMine` true. `isPublic` lets others see it, under the `displayName` in the person's profile (`sources/public/README.md`). They start private.
- **Unfinished:** without an ingredient and a step (`isFinished`) it shows under Mine only. It is never suggested, and never public.
- **Ingredients** come from the food catalogue, with an amount. Anything else is kept in the person's own words ("1 tsp vanilla"): it is never matched to the kitchen.
- **Public recipes are suggested too**, on Recipe ideas, like any other source's.
- **A heart on someone else's** saves a copy. Later changes by its maker don't reach it, and it stays if they delete theirs.

| Helper in `core/services/` | What it does |
|---|---|
| `own-recipes.js` | starts a recipe, makes its ids, says when it is finished |
| `recipe-link.js` | finds the link in pasted text, and says which app or website it is |
| `recipe-rows.js` | a Recipe from a source's plain row |

## "Make something up"

From What Do I Cook?'s "What do I cook?", and on Recipe ideas. `RecipeController.generateAIRecipe` → `AIRecipeService.generateRecipe` → `POST /api/import/ideas` (`backend/README.md`, "Making recipes up").

- **"What do I cook?"** opens Recipe ideas with `{ make: true }`: `enter()` asks without waiting, so the screen slides in on the loading picture. The kitchen's Cook button does the same. When the three that are there were made for the same foods and time, they show and nothing is asked; while a request for the same foods runs, the screen waits for it (each request counts towards the 40 a day). `resume()` never asks. Changing the time hides the three; changing it back shows them again.
- **One request at a time** (`recipeSession.running`, with `runningFor` and `runningSince`). A request can't be stopped, so one for other foods waits for it, then asks; the old answer or error is never shown, and when the foods change again meanwhile, the one in between is skipped.

- **What goes first:** the picked foods, at most 8. Nothing has to be picked: with none, the 2 that go off soonest. Never meal prep or expired food. The backend reads the rest of the kitchen itself, and Gemini is told to cook from all of it: what goes first is only where a recipe starts.
- **They fit your macros** when Macro tracking is on and you saved goals: about what is left of today for this meal. The request carries the phone's date and time (`localTime`, from macros), and the backend does the rest (`backend/README.md`, "Fitting the macros"). Logging a meal doesn't change the three that are there: "Show me 3 others" makes new ones for what is left then. No screen says so, and the demo's canned recipes don't follow the goals.
- **Three to pick from** take the place of the ideas, in kitchen-matched cards. "PanPan’s recipes", other picked foods or another time chip bring the ideas back.
- **"Show me 3 others"** asks "What put you off?" first. The shown recipes that weren't opened go in the profile's `recipeTurnedDown` (the newest 20, with the reason and one time for all three), and then three others are made. Trying again after an error doesn't count twice, and a recipe that is opened after all is taken out. Going back or closing keeps nothing. Gemini is told about them; PanPan itself blocks only a title that was turned down and a mix called odd in two refreshes. Settings shows how many there are, with Forget.
- **Until the heart** they last for the session only (`recipe-session.js`). The `ai-generated` source finds any of them, but only offers the ones that were opened.
- **While it works** PanPan tosses the foods that were sent over a loading bar (`views/parts/MakingUp.js`, Claude Design's Pan Toss), lying over the cards and under the header, so Back still works. The bar slows down and waits at 95%, and fills when the recipes are there. It shows for "Make something up", "Show me 3 others" and Try again. A second tap asks nothing new. Leaving is fine: the three are there when the screen is opened again, and the bar goes on where it was.
- **When it fails** the ideas stay, and `shared/errors/` says why, with "Try again" when that can help.
- **The Recipe page** has the Generated chip and a line about allergies.

Changes for the team to agree for V5: `isMine` and `isPublic` on Recipe, and an operation to delete a recipe on LocalRepository (today `core/data/remove-recipe.js`).

## Mocks

"Make something up" is a MOCK in the demo only (`core/services/mock-ideas.js`): three canned recipes from the prototype's rule, after 5 seconds so the loading picture can be seen (AIRecipeService's `demoWait`). With an account it is real. The other recipes are sample data (`sources/database/README.md`), and reading a link is real (`sources/reel-import/README.md`).

## How to add a datapoint

Add one line to the model's schema (for example `core/schema/recipe.schema.js`). Optionally add values in the sample data and the seed files; rows without it get the `default`.

## How to add a source

1. Copy `_template/` to `sources/<id>/`.
2. Fill `source.js`: every field in `core/source-contract.js` (`id`, `icon`, `isAvailable()`, `listRecipes(filter)`, `getRecipe(id)`). The last three are async.
3. Add one import line to `core/sources.js` and the source's name to its list.

Never put source-specific code in `core/`.

## Status

Phase 5: What Do I Cook?, Recipe ideas, Saved and the Recipe page are built, on the `database` source. Phase 6: `showMacrosPerServing`, the chip with what one portion holds, for every kind of recipe. Phase 7: "Make something up".

| Still to come | Phase |
|---|---|
| The rest of `reel-import`: `checkAvailability`, `showHaveAndNeed`, `showCookOptions` | 7 |

Your own recipes have no cookware, timers on steps, or pictures yet. Left out because V4 has nothing for them: the meal and diet chips, and Just bought. `swapIngredient` works, but no screen has a button for it.
