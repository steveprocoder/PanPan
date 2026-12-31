# Shopping

**Purpose.** The shopping list. Shopping Day suggests what to buy (run out, running low, going out of date) and takes typed food; Make shopping list turns the picks into My List, where food is ticked off by group. Scanning the receipt puts the food in the kitchen and ends the list.

## Screens

Shopping Day (route `shopping`) and My List (route `list`), both ShoppingListView with ShoppingListController. Each drawing is in `views/parts/` (`ShoppingDay.js`, `MyList.js`). See `SCREEN-MAP.md`.

## Diagram classes

ShoppingList, ShoppingListEntry, ReplenishmentSuggestion «M» · ShoppingListController «C» · ShoppingListView «V».

## Public API (`index.js`)

- `routes`: `shopping` (params `{ screen: 'day' }`) and `list` (params `{ screen: 'list' }`; `router.go('list', { make: true })` turns the draft into the active list)
- `collections`: `shoppingLists`, `shoppingListEntries`
- `ShoppingListController`: for Home (`loadList`), Use soon (`addManualEntry`) and the Recipe page (`addMissingIngredients`, `offerInventoryUpdate`)
- `ShoppingListEntry`: for Use soon, which adds binned food
- `listUndo.remember(transactionId, entryId)`: undoing that kitchen change takes the entry off again
- `start()`: the list starts to follow the kitchen and the receipts. `core/app.js` calls it once, after the seeds load

## Collections owned

`shoppingLists`, `shoppingListEntries`, seeded with one draft holding honey and lemon (the food that has run out). ShoppingList keeps its entries in memory, each with its food (`entry.item`); they are stored in `shoppingListEntries` with `listId`.

`replenishmentSuggestions` is not a collection: V4's LocalRepository has no method for it, so suggestions are worked out from the kitchen each time and never saved.

## Events

| Event | Payload | When |
|---|---|---|
| `shopping:changed` | `{ reason }` | after every saved change. `reason` is `add`, `remove`, `edit`, `made`, `bought`, `recipe`, `ran-out`, `undone` or `completed`. Both screens, Home and the Recipe page listen |

`services/list-listener.js` listens to:

| Event | What it does |
|---|---|
| `inventory:ran-out` | adds the food to the current list (`entrySource: 'ran-out'`), unless it is there already |
| `inventory:undone` | takes off the entry that change added, unless it is in the basket already |
| `ocr:receipt-confirmed` | ends an active list and starts a new empty draft. A draft is left alone |

## How it works

- **One current list.** It is the newest list that isn't `done`: `draft` is Shopping Day's picks, `active` is My List, `done` is bought or deleted. Every change goes through `changeList` (`services/current-list.js`): one after another, saved, then announced.
- **One entry per family**, in whole packs (1 to 99). Adding food that is there keeps the larger pack count. Typed names are up to 40 characters.
- **While a list is active** Shopping Day's picks are locked, and its button reads "Open my list".
- **Add missing** (`addMissingIngredients(match)`, from the Recipe page) puts each food the recipe is short of on the list, in shop packs, with `entrySource: 'recipe'`. It gives back how many foods were added. Food that is already there keeps its one entry, and its packs go up if the recipe needs more. A draft becomes the active list, with its picks.
- **Make, take off and delete** have no operation on V4. They are `enter({ make })`, `editEntry(entry)` with `packCount` 0, and the same for every entry. An active list that loses its last entry is completed.
- **Bought food reaches the kitchen through Confirm shop**, not from the ticks. "Scan my receipt" (`offerInventoryUpdate`) opens `scan-receipt`; the receipt feature then calls `InventoryController.addItem`.
- **Chips** on Shopping Day are typed or searched food, and picked food with no tile on the screen, so nothing on the list is hidden.

## Mocks

None of its own. The mock receipt prints this list (`features/ocr/scanners/receipt/`), reading it through LocalRepository.

## How to add a datapoint

Add one line to the model's schema (for example `schema/shopping-list-entry.schema.js`).

## Status

Built: Phase 4, and `addMissingIngredients` in Phase 5. The ~kcal tag opens Food macros (Phase 6).
