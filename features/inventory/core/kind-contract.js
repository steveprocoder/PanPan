/* Helper, not on class diagram · the kind contract: what every inventory kind (food, cookware) provides; check(kind) throws if a field is missing */
import { EMOJI } from '../../../design-system/icons/icons.js';

/**
 * @typedef {Object} Kind
 * @property {string}   id          short name, e.g. 'food'
 * @property {string}   icon        a PanPan.Emoji name (must be in design-system/icons/icons.js)
 * @property {Function} model       the entity model class this kind stores (extends core/base/Model.js)
 * @property {Object}   schema      that model's schema
 * @property {string}   collection  that model's collection, e.g. 'foodBatches'
 * @property {Object<string, Function>} views  the kind's view classes, by name
 * @property {Array<{name: string, view: Function, controller?: Function}>} routes  the kind's screens
 * @property {Object<string, {model: Function, seed?: Function}>} [collections]  the collections this kind owns, with their model
 *                                  and seed file (ARCHITECTURE.md section 4); inventory/index.js adds them to the master's. Optional
 */

const FIELDS = {
  id: 'string',
  icon: 'string',
  model: 'function',
  schema: 'object',
  collection: 'string',
  views: 'object',
  routes: 'array',
};

/** Throws if the kind is missing a field or has the wrong type; returns the kind. */
export function check(kind) {
  for (const [field, type] of Object.entries(FIELDS)) {
    const value = kind?.[field];
    const ok = type === 'array' ? Array.isArray(value) : typeof value === type && value !== null;
    if (!ok) throw new Error(`Inventory kind '${kind?.id ?? '?'}' needs ${field} (${type})`);
  }
  if (kind.collections !== undefined) checkCollections(kind);
  if (!Object.hasOwn(EMOJI, kind.icon)) throw new Error(`Inventory kind '${kind.id}' icon '${kind.icon}' is not an icon in icons.js`);
  return kind;
}

/** collections is optional; when given, every entry needs a model, and a seed (if any) must be a function. */
function checkCollections(kind) {
  if (typeof kind.collections !== 'object' || kind.collections === null || Array.isArray(kind.collections)) {
    throw new Error(`Inventory kind '${kind.id}' needs collections to be { name: { model, seed } }`);
  }
  for (const [name, entry] of Object.entries(kind.collections)) {
    if (typeof entry?.model !== 'function') throw new Error(`Inventory kind '${kind.id}' collection '${name}' needs a model`);
    if (entry.seed !== undefined && typeof entry.seed !== 'function') throw new Error(`Inventory kind '${kind.id}' collection '${name}' needs seed to be a function`);
  }
}
