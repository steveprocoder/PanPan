# Reel import (recipe source)

**Purpose.** Turn an Instagram Reel or TikTok link (shared or pasted) into a recipe draft from its captions, speech and on-screen text, let the user check the ingredients and steps, then save it. If the video cannot be read, offer manual entry.

## Screens

The upload card on Saved, then Check recipe (ReelImportView).

## Diagram classes

ReelImport, VideoEvidence, TranscriptionService «M» · ReelImportController «C» · ReelImportView «V».

## Plug-in object (`source.js`)

`id: 'reel-import'`, `icon: 'video'`; until Phase 7 `isAvailable()` gives `false`, `listRecipes()` nothing and `getRecipe()` `null`, so the app carries on without it.

## Collections owned

`reelImports`, `videoEvidence`. No seed file yet.

## Events

None yet.

## Mocks

TranscriptionService is MOCK when built ("Video import" and "Shared from TikTok" in the prototype's `MOCKS`).

## How to add a datapoint

Add one line to `schema/reel-import.schema.js` or `schema/video-evidence.schema.js`.

## Status

Not built (Phase 7). The source is registered and says it isn't available.
