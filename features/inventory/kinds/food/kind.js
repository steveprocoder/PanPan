/* Helper, not on class diagram · the food kind: plugs FoodBatch and its screens into the inventory master */
import { FoodBatch } from './models/FoodBatch.js';
import { FoodBatchSchema } from './schema/food-batch.schema.js';
import { KitchenView } from './views/KitchenView.js';
import { InventoryView } from './views/InventoryView.js';

export default {
  id: 'food',
  icon: 'apple',
  model: FoodBatch,
  schema: FoodBatchSchema,
  collection: FoodBatch.collection,
  views: { KitchenView, InventoryView },
  routes: [], // Phase 2: My Kitchen, Fridge, Cupboard, Add or edit food
};
