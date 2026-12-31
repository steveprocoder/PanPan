# Inventory (master: kinds)

**Purpose.** Everything the kitchen holds: food batches, where they are stored, the history of what was used or binned (with undo), and the cookware you own. It is a master feature: each sort of thing it holds is a **kind** plug-in.

## Screens

My Kitchen, Fridge, Cupboard, Add or edit food (kind `food`) · My Inventory (kind `cookware`). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | InventoryStore, StorageLocation, InventoryTransaction «M» · InventoryController «C» |
| `kinds/food/` | FoodBatch, ExpiryEstimationService «M» · KitchenView, FoodFormView «V» |
| `kinds/cookware/` | CookwareItem «M» · CookwareView «V» |

## Public API (`index.js`)

- `kinds`: the checked kind plug-ins (`food`, `cookware`)
- `routes`: every kind's screens: `kitchen`, `fridge`, `cupboard`, `foodedit` (params `{ mode: 'add', place: 'fridge' | 'cupboard' }` or `{ mode: 'edit', batchId }`), `inventory`
- `collections`: the master's own, then each kind's
- `FoodCard({ data, where, showMacros })` and `placeCard(card, food, frame)`: the food card beside a food, for any screen that shows food
- `InventoryController`, `ExpiryEstimationService`, `FoodBatch`, `foodName`, `shortDay`, `fmtAmt`: for the receipt scanner, which adds the food of a confirmed receipt with `addItem` and proposes best-before dates
- `FoodTile` (with `setPicked`), `foodCardData`, `placeText`, `amtText`, `useByText`, `OFF_DAYS`: for Shopping Day, Use soon and Settings, which show food the same way. `FoodTile` takes an optional `className` and `iconSize`
- `cookPicks`: the foods picked to cook (`list()`, `has()`, `toggle()`, `remove()`, `clear()`, by family id); What Do I Cook? shares it, and the recipe ranking reads it
- `keepMealPrep(session, portions, place)`: puts what is left of a cooked meal in tubs in the `'fridge'` or `'freezer'`, and gives how many. One save, and trying again can't double them
- `poolFor(store, { itemId, familyId }, today)`: the batches a recipe's ingredient can use, soonest to expire first: its own item's, or with none of those the rest of its family's. Never expired food or meal prep
- `halves`: how counted food reads (`1½`)

## Collections owned

`inventoryStores`, `storageLocations`, `inventoryTransactions` (core) · `foodBatches` (food) · `cookwareItems` (cookware). Each has a seed file in its own `data/`; `inventoryTransactions` starts empty.

## Events

On `core/event-bus.js`. Payloads carry ids and numbers only, never models or page elements.

| Event | Payload | When |
|---|---|---|
| `inventory:picks-changed` | `{ familyIds }` | a food is picked or unpicked to cook |
| `inventory:changed` | `{ reason }` | after every saved change, last of all. `reason` is `bin`, `plate`, `used`, `cooked`, `add`, `edit`, `move`, `rename`, `undo` or `cookware`. Every open inventory screen listens and loads again |
| `inventory:food-eaten` | `{ itemId, grams, transactionId }` | food goes on the plate; macros logs it |
| `inventory:ran-out` | `{ familyId, transactionId }` | the last of a family is eaten, binned, used up or cooked (never meal prep); the shopping feature adds it to the list |
| `inventory:undone` | `{ transactionId, transactionType }` | a change is undone, so others can reverse their side: the shopping list and the food log do |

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

Phase 2 is done: every screen works on seeded data, and a reload puts the seeds back. InventoryController is fully built: `consumeForRecipe` came in Phase 5, with cooking. `markUsedUp` is Use soon's Used up button.

## What changes the kitchen

- Each change loads the kitchen, changes it, saves it and then sends its events. Changes wait for each other, so quick taps can't overwrite one another.
- Bin, plate, used up, add and edit are each logged as an InventoryTransaction, whose `before` lets `undo()` put the batch back. The history shows the latest 20. Changes can be undone in any order: `undo()` takes back only its own change and keeps the later ones.
- Cooking (`consumeForRecipe`) is one change and one save. It takes each ingredient's scaled amount from the batches `poolFor` gives, and skips what isn't there. Every batch it used gets its own `used` transaction, so each can be undone; the history says "Used milk" when some is left and "Used up milk" when none is. It sends no `inventory:food-eaten`: the meal is logged once, on Meal done.
- Moving food goes through `editBatch` and is not logged: a batch whose place alone changed is saved without a transaction, as the prototype's history leaves moves out.
