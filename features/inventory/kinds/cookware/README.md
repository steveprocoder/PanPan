# Cookware (inventory kind)

**Purpose.** The cookware you own (oven, hob, frying pan...), ticked on the My Inventory screen, plus your own custom items. Recipes check it to say which cookware you have.

## Screens

My Inventory (CookwareView).

## Diagram classes

CookwareItem «M» · CookwareView «V». Its controller is the master's InventoryController (`setCookwareOwned`, `addCustomCookware`).

## Plug-in object (`kind.js`)

`id: 'cookware'`, `icon: 'frying pan'`, `model: CookwareItem`, `schema: CookwareItemSchema`, `collection: 'cookwareItems'`, `views: { CookwareView }`, `routes`: `inventory` (CookwareView with InventoryController), `collections: { cookwareItems }`.

## Collections owned

`cookwareItems`, seeded by `data/cookwareItems.seed.js`: the 12 cookware icons, 8 of them owned, as in the prototype.

## Events

InventoryController sends `inventory:changed` `{ reason: 'cookware' }` after every tick, addition or removal. CookwareView listens and loads again.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/cookware-item.schema.js`.

## Status

Phase 2 is done. Typing the name of one of the 12 pictures ticks it instead of adding it again. Your own cookware is never deleted: removing it makes it not owned, and it is hidden until you add it again.
