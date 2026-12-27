# Reel import (recipe source)

**Purpose.** A recipe from a link: a video or post (TikTok, Instagram Reels, YouTube Shorts, Facebook ...) or a website (BBC Good Food ...), shared or pasted. PanPan keeps the link and the person fills in the recipe. Reading the link for them comes in Phase 7. The same screen is used to write a recipe from nothing and to change one of your own.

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
| `tests/check-recipe.test.js` | tests |

## How it works

- **A link** is saved at once as a private, unfinished recipe under Mine (`sourceUrl`, and the app's name in `sourceType`), so it isn't lost. The same link again opens the same recipe.
- **Saving** needs an ingredient and a step (the note on the diagram), and a name if it is public. An amount can stay unknown; the prototype made up 1 or 100 g.
- **Back** asks "Keep your changes?" when there are any. Keep saves it as it is, private if it isn't finished.

## Where reading the link goes (Phase 7)

`ReelImportController.enter` has a ReelImport with `sourceUrl`, `platform` and `status: 'review'` after `startShareImport` or `startLinkImport`. Call `processVideo(reelImport)` there, put what it finds in the draft and pass it to `editDraft(draft)`. When it can't be read, `showImportFailure(reason)` and `showManualEntryOption()` are ready. `placeOf(link).isApp` tells a video or post from a website.

## Plug-in object (`source.js`)

`id: 'reel-import'`, `icon: 'video'`. It offers no recipes itself: finished ones are the person's own, in the master's `recipes` collection. So `isAvailable()` gives `false`.

## Collections owned

`reelImports` and `videoEvidence`, not stored yet: the recipe keeps the link.

## Events

Emits the master's `recipes:saved`.

## Mocks

None yet. TranscriptionService is MOCK when built ("Reading a video, post or website" in Settings' list).

## How to add a datapoint

Add one line to `schema/reel-import.schema.js` or `schema/video-evidence.schema.js`.

## Status

Links and the editor are built. Still to come (Phase 7): `processVideo`, `checkAvailability`, `retryImport`, `getEvidence`, `showProgress`, `showHaveAndNeed`, `showCookOptions`, TranscriptionService and VideoEvidence. `showLinkInput` isn't needed while Saved has the box.
