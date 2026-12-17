# Headset (cooking mode)

**Purpose.** Send the cooking session to a paired headset, which shows the step, ingredients and timer on a panel you can move and resize. Falls back to the phone.

## Screens

"Send to headset" inside Cook with AR (HeadsetPanelView).

## Diagram classes

HeadsetConnection, HeadsetSyncService «M» · HeadsetPanelView «V». Commands go through the AR mode's ARController.

## Plug-in object (`mode.js`)

`id: 'headset'`, `icon: 'headset'`, `route: 'cook-headset'`, `fallback: 'phone'`; `start` and `stop` are stubs until Phase 7.

## Collections owned

`headsetConnections`. No seed file yet.

## Events

None yet.

## Mocks

HeadsetSyncService is MOCK when built.

## How to add a datapoint

Add one line to `schema/headset-connection.schema.js`.

## Status

Phase 0: stubs.
