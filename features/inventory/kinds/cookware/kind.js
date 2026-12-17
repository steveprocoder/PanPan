/* Helper, not on class diagram · the cookware kind: plugs CookwareItem and the My Inventory screen into the inventory master */
import { CookwareItem } from './models/CookwareItem.js';
import { CookwareItemSchema } from './schema/cookware-item.schema.js';
import { CookwareView } from './views/CookwareView.js';
import { InventoryController } from '../../core/controllers/InventoryController.js';

export default {
  id: 'cookware',
  icon: 'frying pan',
  model: CookwareItem,
  schema: CookwareItemSchema,
  collection: CookwareItem.collection,
  views: { CookwareView },
  routes: [{ name: 'inventory', view: CookwareView, controller: InventoryController }],
  collections: { cookwareItems: { model: CookwareItem, seed: () => import('./data/cookwareItems.seed.js') } },
};
