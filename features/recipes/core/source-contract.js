/* Helper, not on class diagram · the source contract: what every recipe source (database, AI generated, reel import) provides; check(source) throws if a field is missing */
import { EMOJI } from '../../../design-system/icons/icons.js';

/**
 * @typedef {Object} Source
 * @property {string} id     short name, e.g. 'database'
 * @property {string} icon   a PanPan.Emoji name (must be in design-system/icons/icons.js)
 * @property {() => Promise<boolean>} isAvailable                        false when the source cannot be used right now
 * @property {(filter: RecipeFilter) => Promise<Recipe[]>} listRecipes   the recipes this source offers that the filter matches, each with
 *                                                                       its ingredients and steps
 * @property {(id: string) => Promise<Recipe|null>} getRecipe            one recipe by its id, or null when the source doesn't have it
 *
 * All three are async, as every real source is (CLAUDE.md rule 6).
 */

const FIELDS = {
  id: 'string',
  icon: 'string',
  isAvailable: 'function',
  listRecipes: 'function',
  getRecipe: 'function',
};

/** Throws if the source is missing a field or has the wrong type; returns the source. */
export function check(source) {
  for (const [field, type] of Object.entries(FIELDS)) {
    const value = source?.[field];
    if (typeof value !== type || value === null) {
      throw new Error(`Recipe source '${source?.id ?? '?'}' needs ${field} (${type})`);
    }
  }
  if (!Object.hasOwn(EMOJI, source.icon)) throw new Error(`Recipe source '${source.id}' icon '${source.icon}' is not an icon in icons.js`);
  return source;
}
