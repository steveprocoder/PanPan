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
- `routes`: empty until Phase 5
- `collections`: empty until seed data is ported

## Collections owned

`cookingSessions`, `cookingTimers` (core) · `arSessions`, `arQuantityEstimates` (ar) · `headsetConnections` (headset). No seed files yet.

## Events

None yet.

## Mocks

ARTrackingService, ARQuantityService (`ar`) and HeadsetSyncService (`headset`) are MOCK when built ("Cook with AR" in the prototype's `MOCKS`). Timer alerts with the app closed go through NotificationService (MOCK, `shared/notifications/`).

## How to add a datapoint

Add one line to the model's schema (for example `core/schema/cooking-session.schema.js`).

## How to add a mode

1. Copy `_template/` to `modes/<id>/`.
2. Fill `mode.js`: every field in `core/mode-contract.js` (`id`, `icon`, `route`, `start(session)`, `stop()`, `fallback`).
3. Add one import line to `core/modes.js` and the mode's name to its list.

Never put mode-specific code in `core/`.

## Status

Phase 0: every class is a stub. The contract and registry work; all three modes are registered.
