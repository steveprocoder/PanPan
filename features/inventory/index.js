/* Helper, not on class diagram · public API of the inventory feature: the only file other features may import */
import { kinds } from './core/kinds.js';
import { InventoryStore } from './core/models/InventoryStore.js';
import { InventoryTransaction } from './core/models/InventoryTransaction.js';
import { StorageLocation } from './core/models/StorageLocation.js';

export { kinds };

/** The food card and placeCard, for any screen that shows food (Shopping Day, What Do I Cook?, ...) */
export { FoodCard, placeCard } from './kinds/food/views/parts/FoodCard.js';

/** The foods picked to cook, shared for the session; every change emits 'inventory:picks-changed'. What Do I Cook? and the ranking read it */
export { cookPicks } from './kinds/food/views/parts/cook-picks.js';

/**
 * For the receipt scanner, which puts confirmed food into the kitchen (ocr imports this file, never inventory's internals):
 * InventoryController.addItem and undo, ExpiryEstimationService for proposed dates, FoodBatch for a proposal that isn't saved,
 * and the texts foodName, shortDay and fmtAmt (amounts and days as the kitchen reads them)
 */
export { InventoryController } from './core/controllers/InventoryController.js';
export { ExpiryEstimationService } from './kinds/food/services/ExpiryEstimationService.js';
export { FoodBatch } from './kinds/food/models/FoodBatch.js';
export { foodName, shortDay, fmtAmt } from './kinds/food/services/food-text.js';

/**
 * For Shopping Day and Use soon, which show food the way the kitchen does: the tile with its tick and hold, what its card says,
 * the place and amount texts, and how many days before its date food counts as going off
 */
export { FoodTile, setPicked } from './kinds/food/views/parts/FoodTile.js';
export { foodCardData } from './kinds/food/services/food-card-data.js';
export { placeText } from './kinds/food/views/parts/kitchen-layout.js';
export { nextAmount } from './kinds/food/services/amount-steps.js';
export { amtText, halves, useByText } from './kinds/food/services/food-text.js';
export { OFF_DAYS } from './kinds/food/services/food-tiles.js';

/** For recipes: which batches an ingredient draws on (poolFor). consumeForRecipe takes from the same ones */
export { poolFor } from './kinds/food/services/recipe-pool.js';

/** For cooking: keepMealPrep(session, portions, 'fridge' or 'freezer') keeps what is left of a meal as tubs */
export { keepMealPrep } from './kinds/food/services/meal-prep.js';

/** Screens: { name, view, controller, params, transition, keepBelow }, from every kind. */
export const routes = kinds.flatMap((kind) => kind.routes);

/** Collections with their model and seed file: the master's own, then each kind's. */
export const collections = {
  inventoryStores: { model: InventoryStore, seed: () => import('./core/data/inventoryStores.seed.js') },
  storageLocations: { model: StorageLocation, seed: () => import('./core/data/storageLocations.seed.js') },
  inventoryTransactions: { model: InventoryTransaction, seed: () => import('./core/data/inventoryTransactions.seed.js') },
  ...Object.assign({}, ...kinds.map((kind) => kind.collections ?? {})),
};
