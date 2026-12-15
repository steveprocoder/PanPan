# Food (inventory kind)

**Purpose.** The food in the kitchen: each purchase is a `FoodBatch` with its amount, place and best-before date (repeat purchases stay separate). Shows the kitchen scene with the cupboard, fridge and fruit bowl, the food card, the bin and plate, and the add or edit food form.

## Screens

My Kitchen, Fridge, Cupboard (KitchenView, with `views/parts/` for the cupboard, fridge and food card) · Add or edit food (InventoryView).

## Diagram classes

FoodBatch, ExpiryEstimationService «M» · KitchenView, InventoryView «V». Its controller is the master's InventoryController.

## Plug-in object (`kind.js`)

`id: 'food'`, `icon: 'apple'`, `model: FoodBatch`, `schema: FoodBatchSchema`, `collection: 'foodBatches'`, `views: { KitchenView, InventoryView }`, `routes`: `kitchen`, `fridge`, `cupboard` (all KitchenView with InventoryController, each with its own `{ place }`), `collections: { foodBatches }`.

## How the screens fit together

- InventoryController loads the kitchen and gives KitchenView a plain `scene`: the place, the place names, one tile per family per place with its food card, and the user's preferences. The view calls no models or services.
- The fridge and cupboard are see-through screens over the kitchen (`keepBelow: true`), so the kitchen stays in the page behind them with its door open. On Back they go, and the door swings shut.
- Foods picked to cook live in `views/parts/cook-picks.js`: one set for the session, shared by the three screens and never saved.
- `views/parts/kitchen-layout.js` holds the layout numbers: which places each screen shows, how many foods fit (`CAPS`, `PREVIEW`), and where the furniture stands.

## Collections owned

`foodBatches`, seeded by `data/foodBatches.seed.js`: the prototype's `SEED`, two meal prep tubs, and honey and lemon used up. A used-up batch stays at amount 0 so undo can bring it back.

## Events

- Emits `inventory:picks-changed` `{ familyIds }` whenever a food is picked or unpicked.
- Every open KitchenView listens for `inventory:changed` and `inventory:picks-changed`, and stops when it closes.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/food-batch.schema.js`. Set `card: true` to show it on the food card.

## Status

Phase 2, Part A: FoodBatch, ExpiryEstimationService and the three kitchen screens work (food card, picks, pick bar). Part B: the bin, plate and history, Edit mode, and Add or edit food (InventoryView is still a stub). Cook opens What Do I Cook? in Phase 5.
