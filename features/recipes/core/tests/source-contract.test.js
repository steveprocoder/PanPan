/* Helper, not on class diagram · tests for features/recipes/core/source-contract.js: every registered source passes check(), and a source with a missing field or an unknown icon is refused; the ones without recipes of their own offer nothing */
import { check } from '../source-contract.js';
import { sources } from '../sources.js';
import { recipeSession } from '../services/recipe-session.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { assert, deepEqual, throws } from '../../../../tools/assert.js';

export function everyRegisteredSourcePasses() {
  assert(sources.length > 0, 'expected at least one source');
  for (const plugin of sources) check(plugin);
}

export function refusesAnUnknownIcon() {
  throws(() => check({ ...sources[0], icon: 'not-an-icon' }), 'expected an unknown icon to be refused');
}

export function refusesAMissingField() {
  const { id, ...noId } = sources[0];
  throws(() => check(noId), 'expected a missing id to be refused');
}

export async function theOtherSourcesOfferNothingAtFirst() {
  recipeSession.reset(); // nothing made up yet
  for (const source of sources.filter(({ id }) => id !== 'database')) {
    deepEqual([await source.isAvailable(), await source.listRecipes(new RecipeFilter()), await source.getRecipe('rec-veggie-omelette')], [false, [], null], source.id);
  }
}
