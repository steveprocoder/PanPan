# Phone (cooking mode)

**Purpose.** Cook step by step on the phone: the current step, its ingredients and timer, back and next, then "Enjoy!" and how much you ate. Every other mode falls back to this one.

## Screens

Cook with phone · Meal done (both CookingView).

## Diagram classes

CookingView «V». Its controller is the master's CookingController.

## Plug-in object (`mode.js`)

`id: 'phone'`, `icon: 'list'`, `route: 'cook-phone'`, `fallback: null`; `start` and `stop` are stubs until Phase 5.

## Collections owned

None of its own.

## Events

None yet.

## Mocks

None.

## How to add a datapoint

Session and timer fields are in `../../core/schema/`.

## Status

Phase 0: stubs.
