/* Helper, not on class diagram · tests for features/inventory/core/kind-contract.js: every registered kind passes check(), and a kind with a missing field or an unknown icon is refused */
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
