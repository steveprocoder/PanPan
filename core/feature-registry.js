/* Helper, not on class diagram · every feature, one import line each: the app loads their routes and collections from here (the only file in core/ that imports features) */
import * as inventory from '../features/inventory/index.js';
import * as ocr from '../features/ocr/index.js';
import * as recipes from '../features/recipes/index.js';
import * as cooking from '../features/cooking/index.js';
import * as shopping from '../features/shopping/index.js';
import * as expiry from '../features/expiry/index.js';
import * as macros from '../features/macros/index.js';
import * as home from '../features/home/index.js';
import * as settings from '../features/settings/index.js';
import * as intro from '../features/intro/index.js';
import { collections as sharedCollections } from '../shared/collections.js';

export const features = { inventory, ocr, recipes, cooking, shopping, expiry, macros, home, settings, intro };

/**
 * Every collection in the app, { name: { model, seed } }: shared/'s and every feature's.
 * HardcodedDataSource loads their seeds; LocalRepository builds their models. A name may be registered only once.
 */
export const collections = {};
const owners = {};
for (const [owner, list] of [['shared', sharedCollections], ...Object.entries(features).map(([name, feature]) => [name, feature.collections ?? {}])]) {
  for (const [name, entry] of Object.entries(list)) {
    if (owners[name]) throw new Error(`Collection '${name}' is registered by both ${owners[name]} and ${owner}`);
    owners[name] = owner;
    collections[name] = entry;
  }
}
