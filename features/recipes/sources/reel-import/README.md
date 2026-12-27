# Reel import (recipe source)

**Purpose.** A recipe from a link: a video or post (TikTok, Instagram Reels, YouTube Shorts, Facebook ...) or a website (BBC Good Food ...), shared or pasted. PanPan keeps the link, reads the recipe behind it, and the person checks it before it is saved. The same screen is used to write a recipe from nothing and to change one of your own.

## Screens

Check recipe (ReelImportView, route `draft`). The box a link is pasted in is on Saved, in the master's `core/` (`AddRecipe.js`).

| Opened with | What for |
|---|---|
| `{}` | write my own |
| `{ link }` | a pasted link |
| `{ link, title, method: 'share' }` | the phone's Share menu, from `core/app.js` (`shared/phone/README.md`) |
| `{ recipeId }` | one of your own again |

## Diagram classes

ReelImport, VideoEvidence, TranscriptionService «M» · ReelImportController «C» · ReelImportView «V».

## Files that are not on the diagram

| File | What it does |
|---|---|
| `services/recipe-draft.js` | what the screen shows of the recipe, what its buttons change, and what it still needs |
| `views/parts/RecipeEditor.js` | draws the screen |
| `tests/check-recipe.test.js`, `tests/read-link.test.js` | tests |

## How it works

- **A link** is saved at once as a private, unfinished recipe under Mine (`sourceUrl`, and the app's name in `sourceType`), so it isn't lost. The same link again opens the same recipe.
- **Reading it** (below) starts by itself. "Type it in myself" stops it. Nothing it finds is saved until the person taps Save or Keep.
- **Saving** needs an ingredient and a step (the note on the diagram), and a name if it is public. An amount can stay unknown; the prototype made up 1 or 100 g.
- **− and +** take small steps for small amounts (1 g up to 10 g, then 5, 10, 25 and 50; halves of counted food) and go down to 0. An amount of 0 is saved as "no amount": the recipe page shows the food without one, and cooking takes none of it.
- **Back** asks "Keep your changes?" when there are any. Keep saves it as it is, private if it isn't finished.

## Reading the link

`ReelImportController.processVideo(reelImport)`. The backend does the work (`backend/README.md`, Reading recipe links).

1. `TranscriptionService.fetchAccessibleContent` gets the website's recipe, or the post's caption.
2. `AIRecipeService.extractRecipeDraft([], caption)` turns those words into a recipe.
3. Only when that has no ingredients or no steps, and there is a video: `transcribeAudio` and `extractOnScreenText` give what it says and shows, and step 2 runs again with both.

- **Never guessed.** An amount the recipe doesn't give stays "?". `validateRecipe` lists what else it doesn't say, and the screen shows it.
- **Foods** are matched to the catalogue. What isn't in it stays as words ("1 sheet filo pastry"), as when typed in.
- **Cutting and peeling** isn't in the ingredients: the backend puts it in the first steps of the method, unless the method already says it.
- **When it can't be read** the reason is shown, and the person types it in or taps "Read it for me" to try again. That button also shows on a link kept another day, as long as nothing is filled in.
- **In the demo,** or when the backend has no key, it isn't read: the person types it in.

## Plug-in object (`source.js`)

`id: 'reel-import'`, `icon: 'video'`. It offers no recipes itself: finished ones are the person's own, in the master's `recipes` collection. So `isAvailable()` gives `false`.

## Collections owned

`reelImports` and `videoEvidence`, not stored yet: the recipe keeps the link.

## Events

Emits the master's `recipes:saved`.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/reel-import.schema.js` or `schema/video-evidence.schema.js`.

## Status

Links, reading them and the editor are built. Still to come (Phase 7): `checkAvailability`, `showHaveAndNeed`, `showCookOptions`. `showLinkInput` isn't needed while Saved has the box.

Not on the diagram: `evidence` on ReelImport (its VideoEvidence, held in memory) and `isMine` and `isPublic` on Recipe. In the code, the operations that ask the backend are async.
