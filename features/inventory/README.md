# Inventory (master: kinds)

**Purpose.** Everything the kitchen holds: food batches, where they are stored, the history of what was used or binned (with undo), and the cookware you own. It is a master feature: each sort of thing it holds is a **kind** plug-in.

## Screens

My Kitchen, Fridge, Cupboard, Add or edit food (kind `food`) · My Inventory (kind `cookware`). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | InventoryStore, StorageLocation, InventoryTransaction «M» · InventoryController «C» |
| `kinds/food/` | FoodBatch, ExpiryEstimationService «M» · KitchenView, InventoryView «V» |
| `kinds/cookware/` | CookwareItem «M» · CookwareView «V» |

## Public API (`index.js`)

- `kinds`: the checked kind plug-ins (`food`, `cookware`)
- `routes`: every kind's screens: `kitchen`, `fridge`, `cupboard` (`foodedit` and `inventory` come in Part B)
- `collections`: the master's own, then each kind's
- `FoodCard({ data, where, showMacros })` and `placeCard(card, food, frame)`: the food card beside a food, for any screen that shows food
- `cookPicks`: the foods picked to cook (`list()`, `has()`, `toggle()`, `remove()`, `clear()`, by family id); What Do I Cook? reads it in Phase 5

## Collections owned

`inventoryStores`, `storageLocations`, `inventoryTransactions` (core) · `foodBatches` (food) · `cookwareItems` (cookware). Each has a seed file in its own `data/`; `inventoryTransactions` starts empty.

## Events

On `core/event-bus.js`. Payloads carry ids and numbers only, never models or page elements.

| Event | Payload | When | Emitted |
|---|---|---|---|
| `inventory:picks-changed` | `{ familyIds }` | a food is picked or unpicked to cook | now |
| `inventory:changed` | `{ reason }` | after every saved change | from Part B; the kitchen screens already listen |
| `inventory:food-eaten` | `{ itemId, grams, transactionId }` | food goes on the plate; Phase 6 logs its macros | from Part B |
| `inventory:ran-out` | `{ familyId, transactionId }` | the last of a family is used; Phase 4 adds it to the shopping list | from Part B |
| `inventory:undone` | `{ transactionId, transactionType }` | a change is undone, so Phases 4 and 6 can reverse their side | from Part B |

## Mocks

None.

## How to add a datapoint

Add one line to the model's schema (for example `kinds/food/schema/food-batch.schema.js`). Optionally add values in the seed file; rows without it get the `default`. Set `card: true` to show it on the food card.

## How to add a kind

1. Copy `_template/` to `kinds/<id>/`.
2. Fill `kind.js`: every field in `core/kind-contract.js` (`id`, `icon`, `model`, `schema`, `collection`, `views`, `routes`, and `collections` with their seed files if it has any).
3. Add one import line to `core/kinds.js` and the kind's name to its list. The app checks it at start-up.

Never put kind-specific code in `core/`.

## Status

Phase 2, Part A: the store, places and transactions work, with seeds, and the kitchen, fridge and cupboard show them. InventoryController has `loadInventory`; Part B builds the methods that change stock, and Phase 5 `consumeForRecipe`.
