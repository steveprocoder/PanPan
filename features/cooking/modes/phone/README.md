# Phone (cooking mode)

**Purpose.** Cook step by step on the phone: the current step, its ingredients and timer, back and next, then "Enjoy!" and how much you ate. Every other mode falls back to this one.

## Screens

Cook with phone · Meal done (both CookingView).

## Diagram classes

CookingView «V». Its controller is the master's CookingController.

## Plug-in object (`mode.js`)

`id: 'phone'`, `icon: 'list'`, `route: 'cook-phone'`, `fallback: null`; `start(session)` opens `cook-phone`; `stop()` has nothing to let go of. The prototype calls this screen `steps`.

## Collections owned

None.

## Events

None of its own. CookingView listens to `cooking:timer-changed`, and changes only the time and the bar on each tick.

## Mocks

None.

## How to add a datapoint

Session and timer fields are in `../../core/schema/`.

## Status

Phase 5: Cook with phone. Phase 6: Meal done (`showLogMealPrompt`, drawn by `views/parts/MealDone.js`), then "Logged 1 portion on today’s macros." (`showCompletion`). CookingView makes its own MacroController, as on the diagram. Left out: the Meal prep card, because V4 has no operation to keep leftovers. `showSourceReference` is Phase 7.
