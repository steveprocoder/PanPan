# AR (cooking mode)

**Purpose.** Cook with the steps anchored on the counter through the camera, and measure an ingredient by pouring until the target is reached. The user always confirms the measured amount. Falls back to the phone if tracking fails.

## Screens

Cook with AR (ARCookingView, with ARMeasureView for measuring).

## Diagram classes

ARSession, ARQuantityEstimate, ARTrackingService, ARQuantityService «M» · ARController «C» · ARCookingView, ARMeasureView «V».

## Plug-in object (`mode.js`)

`id: 'ar'`, `icon: 'camera'`, `route: 'cook-ar'`, `fallback: 'phone'`; `start` and `stop` are stubs until Phase 7.

## Collections owned

`arSessions`, `arQuantityEstimates`. No seed file yet.

## Events

None yet.

## Mocks

ARTrackingService and ARQuantityService are MOCK when built: an illustrated counter stands in for the camera, like the prototype.

## How to add a datapoint

Add one line to `schema/ar-session.schema.js` or `schema/ar-quantity-estimate.schema.js`.

## Status

Phase 0: stubs.
