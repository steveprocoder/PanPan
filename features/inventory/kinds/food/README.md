# Food (inventory kind)

**Purpose.** The food in the kitchen: each purchase is a `FoodBatch` with its amount, place and best-before date (repeat purchases stay separate). Shows the kitchen scene with the cupboard, fridge and fruit bowl, the food card, the bin and plate, and the add or edit food form.

## Screens

My Kitchen, Fridge, Cupboard (KitchenView, with `views/parts/` for the cupboard, fridge and food card) · Add or edit food (InventoryView).

## Diagram classes

FoodBatch, ExpiryEstimationService «M» · KitchenView, InventoryView «V». Its controller is the master's InventoryController.

## Plug-in object (`kind.js`)

`id: 'food'`, `icon: 'apple'`, `model: FoodBatch`, `schema: FoodBatchSchema`, `collection: 'foodBatches'`, `views: { KitchenView, InventoryView }`, `routes: []` (Phase 2).

## Collections owned

`foodBatches`. No seed file yet (Phase 2 ports `SEED` from the prototype).

## Events

None yet.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/food-batch.schema.js`. Set `card: true` to show it on the food card.

## Status

Phase 0: stubs.
