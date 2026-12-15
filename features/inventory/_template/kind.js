/* Helper, not on class diagram · TEMPLATE: a new inventory kind. Copy this folder to features/inventory/kinds/<id>/, fill every field, then add it to core/kinds.js */
// import { MyItem } from './models/MyItem.js';
// import { MyItemSchema } from './schema/my-item.schema.js';
// import { MyItemView } from './views/MyItemView.js';

export default {
  id: 'my-kind',          // short name
  icon: 'list',           // a PanPan.Emoji name
  model: null,            // the entity model class (extends core/base/Model.js)
  schema: null,           // that model's schema
  collection: '',         // that model's collection, e.g. 'myItems'
  views: {},              // the kind's view classes, by name
  routes: [],             // the kind's screens: { name, view, controller }
  collections: {},        // the collections it owns: { myItems: { model: MyItem, seed: () => import('./data/myItems.seed.js') } } (optional)
};
