/* Helper, not on class diagram · public API of the inventory feature: the only file other features may import */
import { kinds } from './core/kinds.js';
import { InventoryStore } from './core/models/InventoryStore.js';
import { InventoryTransaction } from './core/models/InventoryTransaction.js';
import { StorageLocation } from './core/models/StorageLocation.js';

export { kinds };

/** The food card and placeCard, for any screen that shows food (Shopping Day, What Do I Cook?, ...) */
export { FoodCard, placeCard } from './kinds/food/views/parts/FoodCard.js';

/** The foods picked to cook, shared for the session; every change emits 'inventory:picks-changed'. What Do I Cook? reads it (Phase 5) */
export { cookPicks } from './kinds/food/views/parts/cook-picks.js';

/** Screens: { name, view, controller, params, transition, keepBelow }, from every kind. */
export const routes = kinds.flatMap((kind) => kind.routes);

/** Collections with their model and seed file: the master's own, then each kind's. */
export const collections = {
  inventoryStores: { model: InventoryStore, seed: () => import('./core/data/inventoryStores.seed.js') },
  storageLocations: { model: StorageLocation, seed: () => import('./core/data/storageLocations.seed.js') },
  inventoryTransactions: { model: InventoryTransaction, seed: () => import('./core/data/inventoryTransactions.seed.js') },
  ...Object.assign({}, ...kinds.map((kind) => kind.collections ?? {})),
};
