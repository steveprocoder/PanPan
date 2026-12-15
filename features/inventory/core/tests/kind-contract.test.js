/* Helper, not on class diagram · tests for features/inventory/core/kind-contract.js: every registered kind passes check(), and a kind with a missing field, an unknown icon or a broken collection is refused */
import { check } from '../kind-contract.js';
import { kinds } from '../kinds.js';
import { assert, throws } from '../../../../tools/assert.js';

export function everyRegisteredKindPasses() {
  assert(kinds.length > 0, 'expected at least one kind');
  for (const plugin of kinds) check(plugin);
}

export function refusesAnUnknownIcon() {
  throws(() => check({ ...kinds[0], icon: 'not-an-icon' }), 'expected an unknown icon to be refused');
}

export function refusesAMissingField() {
  const { id, ...noId } = kinds[0];
  throws(() => check(noId), 'expected a missing id to be refused');
}

export function acceptsAKindWithoutCollections() {
  const { collections, ...rest } = kinds[0];
  check(rest);
}

export function everyKindBringsItsOwnCollectionWithASeed() {
  for (const kind of kinds) {
    const entry = kind.collections?.[kind.collection];
    assert(entry?.model === kind.model, `${kind.id} registers ${kind.collection} with its model`);
    assert(typeof entry.seed === 'function', `${kind.id} registers a seed`);
  }
}

export function refusesBrokenCollections() {
  throws(() => check({ ...kinds[0], collections: [] }), 'expected a list to be refused');
  throws(() => check({ ...kinds[0], collections: { things: {} } }), 'expected an entry without a model to be refused');
  throws(() => check({ ...kinds[0], collections: { things: { model: kinds[0].model, seed: 'file.js' } } }), 'expected a seed that is not a function to be refused');
}
