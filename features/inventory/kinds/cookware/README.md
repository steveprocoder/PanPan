# Cookware (inventory kind)

**Purpose.** The cookware you own (oven, hob, frying pan...), ticked on the My Cookware screen. Recipes check it to say which cookware you have.

## Screens

My Cookware (CookwareView).

## Diagram classes

CookwareItem «M» · CookwareView «V». Its controller is the master's InventoryController (`setCookwareOwned`, `addCustomCookware`).

## Plug-in object (`kind.js`)

`id: 'cookware'`, `icon: 'frying pan'`, `model: CookwareItem`, `schema: CookwareItemSchema`, `collection: 'cookwareItems'`, `views: { CookwareView }`, `routes`: `inventory` (CookwareView with InventoryController), `collections: { cookwareItems }`.

## Collections owned

`cookwareItems`, seeded by `data/cookwareItems.seed.js`: the 32 cookware icons: the prototype's 12, 8 of them owned, and 20 more that recipes ask for. A new one is a line there and in `inventoryStores.seed.js`, a drawing in `icons.js` and a line in `COOKWARE` in `backend/recipe_draft.py`; then run `node tools/export-seeds.mjs`. Accounts that already exist get it the next time they open the app (`add_new_cookware` in `backend/database.py`).

## Events

InventoryController sends `inventory:changed` `{ reason: 'cookware' }` after every tick, addition or removal. CookwareView listens and loads again.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/cookware-item.schema.js`.

## Status

Phase 2 is done. There is no field to type your own any more, as recipes can only ask for cookware PanPan knows: `showAddCustomItem` isn't used, and nothing calls `addCustomCookware`. Ones typed in before still show under the pictures until they are removed.
