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
- `routes`: empty until Phase 2
- `collections`: empty until seed data is ported

## Collections owned

`inventoryStores`, `storageLocations`, `inventoryTransactions` (core) · `foodBatches` (food) · `cookwareItems` (cookware). No seed files yet.

## Events

None yet. When stock changes the controller will emit `'inventory:changed'` (ARCHITECTURE.md section 3).

## Mocks

None.

## How to add a datapoint

Add one line to the model's schema (for example `kinds/food/schema/food-batch.schema.js`). Optionally add values in the seed file; rows without it get the `default`. Set `card: true` to show it on the food card.

## How to add a kind

1. Copy `_template/` to `kinds/<id>/`.
2. Fill `kind.js`: every field in `core/kind-contract.js` (`id`, `icon`, `model`, `schema`, `collection`, `views`, `routes`).
3. Add one import line to `core/kinds.js` and the kind's name to its list. The app checks it at start-up.

Never put kind-specific code in `core/`.

## Status

Phase 0: every class is a stub. The contract and registry work; both kinds are registered.
