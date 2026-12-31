# Cooking (master: modes)

**Purpose.** Guided cooking: one step at a time, with step timers, the ingredients each step uses, and at the end taking what was used out of the kitchen and logging the meal. How the steps are shown is a **mode** plug-in: on the phone, in AR on the counter, or on a headset. A mode that fails falls back to another (in the end, the phone).

## Screens

How to cook (CookModeView) · Cook with phone, Meal done (CookingView, mode `phone`) · Cook with AR (ARCookingView, ARMeasureView and HeadsetPanelView, modes `ar` and `headset`). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | CookingSession, CookingTimer «M» · CookingController «C» · CookModeView «V» |
| `modes/phone/` | CookingView «V» |
| `modes/ar/` | ARSession, ARQuantityEstimate, ARTrackingService, ARQuantityService «M» · ARController «C» · ARCookingView, ARMeasureView «V» |
| `modes/headset/` | HeadsetConnection, HeadsetSyncService «M» · HeadsetPanelView «V» |

## Public API (`index.js`)

- `modes`: the checked mode plug-ins (`phone`, `ar`, `headset`)
- `routes`: `cookhow` (How to cook, params `{ recipe, servings }`: the Recipe its page shows, with its food and cookware filled in) and `cook-phone` (the phone mode's screen, which shows the session being cooked). Opened without a recipe or a session, they go back
- `collections`: none

## Collections owned

None. A session and its timers last until the app is reloaded, because V4's LocalRepository has no operation to save them: `cookingSessions` and `cookingTimers` are not used. `arSessions`, `arQuantityEstimates` (ar) and `headsetConnections` (headset) are for Phase 7.

## Events

| Event | Payload | When |
|---|---|---|
| `cooking:timer-changed` | `{ timerId, status, remainingSeconds }` | a timer starts, pauses, resumes, is cancelled or ends, and every half second while one runs. `status` is `running`, `paused`, `done` or `cancelled` |

## How it works

- **One session** at a time, in `core/services/cooking-session.js`. Every CookingController shares it, so it goes on while other screens are open. Starting the same recipe again goes on with it from step 1, timers included. Starting another recipe ends it.
- **Timers** each belong to a step, and several can run at once. The time left is worked out from the moment the timer ends, so it stays right if the phone was asleep. On other steps a timer shows as a chip; tap it to go to its step.
- **When a timer ends**, `NotificationService.sendTimerAlert` shows "Time’s up", whichever screen is open.
- **Done** takes the food out of the kitchen with `InventoryController.consumeForRecipe(session)` (the same batches the recipe page counted), then stops the timers and ends the session. Each batch can be undone in the kitchen's history. A second tap does nothing. If the food can't be saved nothing has ended, and Done can be tapped again. A Done tap within half a second of Next is ignored, as the second half of a double tap. Opening the same recipe again goes on at the step it was left on.
- **Meal prep.** On Meal done, what you didn't eat goes in tubs, one a portion, in the fridge (3 days) or freezer (a month), or isn't kept. The view calls `scene.keepRest(portions, place)`, which is inventory's `keepMealPrep`. The meal is logged first. If the tubs then can't be saved, the button can be tapped again: the meal is not logged twice.
- **Modes that can run** are the ones whose route the app has (`listModes()`). How to cook fades the others.

## Mocks

ARTrackingService, ARQuantityService (`ar`) and HeadsetSyncService (`headset`) will be MOCK (Phase 7; "Cook with AR" in the prototype's `MOCKS`). Timer alerts go through NotificationService, whose engine is a MOCK (`shared/notifications/`): nothing rings when the app is closed.

## How to add a datapoint

Add one line to the model's schema (for example `core/schema/cooking-session.schema.js`).

## How to add a mode

1. Copy `_template/` to `modes/<id>/`.
2. Fill `mode.js`: every field in `core/mode-contract.js` (`id`, `icon`, `route`, `start(session)`, `stop()`, `fallback`).
3. Add one import line to `core/modes.js` and the mode's name to its list.

Never put mode-specific code in `core/`.

## Status

Phase 5: How to cook and Cook with phone are built. Phase 6: Meal done, with meal prep.

| Still to come | Phase |
|---|---|
| `CookingView.showSourceReference` (imported recipes) | 7 |
| The `ar` and `headset` modes | 7 |
