# Expiry

**Purpose.** Use-soon alerts: finds food going off within the alert period (3 days by default, changed in Settings), sends a gentle alert, and offers keep, used up, bin (and replenish) or cook with it.

## Screens

Use soon (route `expiring`, ExpiryAlertView). Home's chip shows the first foods and the count, and opens it. See `SCREEN-MAP.md`.

## Diagram classes

ExpiryAlert «M» · ExpiryController «C» · ExpiryAlertView «V».

## Public API (`index.js`)

- `routes`: `expiring`
- `ExpiryController`: for Home, whose `checkInventory(today)` gives the latest alert (its `getAffectedBatches()` are the food still to use soon) and sends it when it is new
- `expirySession`: for Home's tests, which `reset()` it
- `collections`: none

## Collections owned

None yet. Alerts and the food you kept live for the session in `services/expiry-session.js`, which every ExpiryController shares. V4's LocalRepository has no `loadExpiryAlerts` or `saveExpiryAlert`.

## Events

Emits none of its own. Its actions go through InventoryController and ShoppingListController, which emit `inventory:changed` and `shopping:changed`.

## How it works

- **Food to use soon:** `InventoryStore.getExpiring(profile.expiryAlertDays)` without the food you kept, soonest first. Food with no date is never in it.
- **One alert per new food.** An alert is sent when some of that food is in none of this session's alerts: once as the app opens, and again when more food starts going off (for example after raising the alert days). Binning, using or keeping food sends nothing.
- **Delivery** is NotificationService's (`shared/notifications/`): the phone when notifications are on, the watch when one is paired. If it fails, Home's chip still shows the food.
- **The words** come from `services/alert-text.js`: "Milk goes off in 2 days, and 3 more".
- **Keep** hides the food for the session. **Used up** calls `markUsedUp`. **Bin** calls `removeBatch` and puts the food on the shopping list (meal prep is only binned). **Cook** adds the food to `cookPicks` and opens `cook` (What Do I Cook?), where it is already picked. The diagram's line to RecipeController isn't used for this: the picks put those recipes first.
- **The message** (`shared/notifications/views/message.js`) stays 3.2 seconds. Undo puts the food back, and takes it off the list if binning put it there.

## Mocks

The notification itself: `shared/notifications/README.md`.

## How to add a datapoint

Add one line to `schema/expiry-alert.schema.js`.

## Status

Built (Phase 4). Since Phase 5, `findRecipe` opens What Do I Cook?.
