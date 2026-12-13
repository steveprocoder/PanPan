# Shopping

**Purpose.** The shopping list. Shopping Day suggests what to buy (run out, running low, going off); recipes add only confirmed shortfalls; entries are grouped and ticked off in the basket; bought food can go straight into the inventory.

## Screens

Shopping Day, My List (both ShoppingListView). See `SCREEN-MAP.md`.

## Diagram classes

ShoppingList, ShoppingListEntry, ReplenishmentSuggestion «M» · ShoppingListController «C» · ShoppingListView «V».

## Public API (`index.js`)

- `routes`: empty until Phase 4
- `collections`: empty until seed data is ported

## Collections owned

`shoppingLists`, `shoppingListEntries`, `replenishmentSuggestions`. No seed files yet.

## Events

None yet.

## Mocks

None.

## How to add a datapoint

Add one line to the model's schema (for example `schema/shopping-list-entry.schema.js`).

## Status

Phase 0: every class is a stub.
