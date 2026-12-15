# Cookware (inventory kind)

**Purpose.** The cookware you own (oven, hob, frying pan...), ticked on the My Inventory screen, plus your own custom items. Recipes check it to say which cookware you have.

## Screens

My Inventory (CookwareView).

## Diagram classes

CookwareItem «M» · CookwareView «V». Its controller is the master's InventoryController (`setCookwareOwned`, `addCustomCookware`).

## Plug-in object (`kind.js`)

`id: 'cookware'`, `icon: 'frying pan'`, `model: CookwareItem`, `schema: CookwareItemSchema`, `collection: 'cookwareItems'`, `views: { CookwareView }`, `routes: []` (Phase 2, Part B), `collections: { cookwareItems }`.

## Collections owned

`cookwareItems`, seeded by `data/cookwareItems.seed.js`: the 12 cookware icons, 8 of them owned, as in the prototype.

## Events

None yet.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/cookware-item.schema.js`.

## Status

Phase 2, Part A: CookwareItem and its seed. My Inventory (CookwareView) comes in Part B.
