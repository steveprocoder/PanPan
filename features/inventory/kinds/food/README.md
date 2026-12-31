# Food (inventory kind)

**Purpose.** The food in the kitchen: each purchase is a `FoodBatch` with its amount, place and best-before date (repeat purchases stay separate). Shows the kitchen scene with the cupboard, fridge and fruit bowl, the food card, the bin and plate, and the add or edit food form.

## Screens

My Kitchen, Fridge, Cupboard (KitchenView, with `views/parts/` for the cupboard, fridge and food card) · Add or edit food (FoodFormView).

## Diagram classes

FoodBatch, ExpiryEstimationService «M» · KitchenView, FoodFormView «V». Its controller is the master's InventoryController.

## Plug-in object (`kind.js`)

`id: 'food'`, `icon: 'apple'`, `model: FoodBatch`, `schema: FoodBatchSchema`, `collection: 'foodBatches'`, `views: { KitchenView, FoodFormView }`, `routes`: `kitchen`, `fridge`, `cupboard` (all KitchenView with InventoryController, each with its own `{ place }`) and `foodedit` (FoodFormView), `collections: { foodBatches }`.

## How the screens fit together

- InventoryController loads the kitchen and gives KitchenView a plain `scene`: the place, the place names, one tile per family per place with its food card, the words for the latest changes, the user's preferences, and `renamePlace(locationId, name)`. The view calls no models or services.
- The fridge and cupboard are see-through screens over the kitchen (`keepBelow: true`), so the kitchen stays in the page behind them with its door open. On Back they go, and the door swings shut.
- Foods picked to cook live in `views/parts/cook-picks.js`: one set for the session, shared by the three screens and never saved.
- Food is dragged to the bin or plate by `views/parts/food-drag.js`. The bin takes the tile's most urgent batch (`removeBatch`), the plate one portion of it (`eatPortion`).
- After a change, the screen on top says what happened for 3.2 seconds, with Undo (`shared/notifications/views/message.js`). For the plate it says what macros logged ("Added banana to your calories for today") while macro tracking is on. For the bin and plate the user can turn that off (`undoPromptEnabled`). My Kitchen's history button lists the latest 20 changes (`views/parts/HistoryPanel.js`).
- Edit mode (`views/parts/edit-mode.js`) is one state shared by the fridge, cupboard and food form: a tap opens the food's most urgent batch, the cupboard's shelves can be renamed, and Move in the form goes back to the cupboard with that food ready to place (within `CAPS`). While moving, tapping a food puts it on that food's shelf.
- Add or edit food draws a plain `form` (`services/food-form.js`) that InventoryController makes. It holds what is being typed; saving goes through `addItem` or `editBatch`. − and + take small steps for small amounts (`services/amount-steps.js`, also used on Check recipe) and go down to 0: saving food at 0 marks it used up, with undo, and new food at 0 can't be added. A food with several packs shows a chip for each (date and amount); the others are locked once something is changed, until it is saved.
- `views/parts/kitchen-layout.js` holds the layout numbers: which places each screen shows, how many foods fit (`CAPS`, `PREVIEW`), and where the furniture stands.

## Collections owned

`foodBatches`, seeded by `data/foodBatches.seed.js`: the prototype's `SEED`, two meal prep tubs, and honey and lemon used up. A used-up batch stays at amount 0 so undo can bring it back.

Meal prep made by cooking (`services/meal-prep.js`) is a batch for each portion. The food those batches are is saved in `mealPrepFamilies`, `mealPrepItems` (`shared/collections.js`) and `mealPrepProfiles` (macros), because the shared catalogue can't be changed. Each time a meal is cooked it gets its own item, so older tubs keep their macros, and one family by the meal's name.

## Events

- Emits `inventory:picks-changed` `{ familyIds }` whenever a food is picked or unpicked. InventoryController sends the events about stock (the inventory README lists them).
- Every open KitchenView listens for `inventory:changed` and `inventory:picks-changed`, and stops when it closes.
- On a phone smaller than the scene, the kitchen is drawn smaller to fit (`sceneGeometry`), so its tap areas shrink a little too. More than three foods in the fruit bowl overlap.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/food-batch.schema.js`. Set `card: true` to show it on the food card.

## Status

Phase 2 is done: all four screens work. FoodFormView's `showItems` and `confirmRemoval` stay stubs, because no prototype screen uses them. The Macros button opens Food macros (Phase 6), and Cook opens Recipe ideas (Phase 5).
