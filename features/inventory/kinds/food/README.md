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
- A tap on a food opens its card (`views/parts/FoodCard.js`, opened and closed by `food-cards.js`, as on every screen that shows food): its details, and buttons for Cook with this, Eat (a portion, or what is left), Bin and Edit. Eat, Bin and Edit act on the tile's most urgent batch. Tapping the food again, the ✕, or anywhere else closes it. With food cards off in Settings, a tap picks the food to cook instead.
- Foods picked to cook live in `views/parts/cook-picks.js`: one set for the session, shared by the three screens and never saved.
- Food can also be dragged to the bin or plate by `views/parts/food-drag.js`. The bin takes the tile's most urgent batch (`removeBatch`), the plate one portion of it (`eatPortion`).
- After a change, the screen on top says what happened for 3.2 seconds, with Undo (`views/parts/ChangeToast.js`). For the bin and plate the user can turn that off (`undoPromptEnabled`). My Kitchen's history button lists the latest 20 changes (`views/parts/HistoryPanel.js`).
- Edit mode (`views/parts/edit-mode.js`) is one state shared by the fridge, cupboard and food form: a tap opens the food's most urgent batch, the cupboard's shelves can be renamed, and Move in the form goes to the cupboard with that food ready to place (within `CAPS`).
- Add or edit food draws a plain `form` (`services/food-form.js`) that InventoryController makes. It holds what is being typed; saving goes through `addItem` or `editBatch`. − and + take small steps for small amounts (`services/amount-steps.js`, also used on Check recipe) and go down to 0: saving food at 0 marks it used up, with undo, and new food at 0 can't be added.
- `views/parts/kitchen-layout.js` holds the layout numbers: which places each screen shows, how many foods fit (`CAPS`, `PREVIEW`), and where the furniture stands.

## Collections owned

`foodBatches`, seeded by `data/foodBatches.seed.js`: the prototype's `SEED`, two meal prep tubs, and honey and lemon used up. A used-up batch stays at amount 0 so undo can bring it back.

## Events

- Emits `inventory:picks-changed` `{ familyIds }` whenever a food is picked or unpicked. InventoryController sends the events about stock (the inventory README lists them).
- Every open KitchenView listens for `inventory:changed` and `inventory:picks-changed`, and stops when it closes.

## Mocks

None.

## How to add a datapoint

Add one line to `schema/food-batch.schema.js`. Set `card: true` to show it on the food card.

## Status

Phase 2 is done: all four screens work. FoodFormView's `showItems` and `confirmRemoval` stay stubs, because no prototype screen uses them. The Macros button waits for Phase 6, and Cook opens What Do I Cook? in Phase 5.
