/* Helper, not on class diagram · the food kind: plugs FoodBatch and its screens into the inventory master */
import { FoodBatch } from './models/FoodBatch.js';
import { FoodBatchSchema } from './schema/food-batch.schema.js';
import { KitchenView } from './views/KitchenView.js';
import { InventoryView } from './views/InventoryView.js';
import { InventoryController } from '../../core/controllers/InventoryController.js';

/** The fridge and cupboard are see-through screens over the kitchen: no card shuffle, and the kitchen stays in the page */
const OVER_KITCHEN = { transition: 'none', keepBelow: true };

export default {
  id: 'food',
  icon: 'apple',
  model: FoodBatch,
  schema: FoodBatchSchema,
  collection: FoodBatch.collection,
  views: { KitchenView, InventoryView },
  routes: [ // Phase 2, Part B adds Add or edit food
    { name: 'kitchen', view: KitchenView, controller: InventoryController, params: { place: 'kitchen' } },
    { name: 'fridge', view: KitchenView, controller: InventoryController, params: { place: 'fridge' }, ...OVER_KITCHEN },
    { name: 'cupboard', view: KitchenView, controller: InventoryController, params: { place: 'cupboard' }, ...OVER_KITCHEN },
  ],
  collections: { foodBatches: { model: FoodBatch, seed: () => import('./data/foodBatches.seed.js') } },
};
