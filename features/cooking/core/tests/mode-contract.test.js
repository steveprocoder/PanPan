/* Helper, not on class diagram · tests for features/cooking/core/mode-contract.js: every registered mode passes check(), and a mode with a missing field or an unknown icon is refused */
import { check } from '../mode-contract.js';
import { modes } from '../modes.js';
import { assert, throws } from '../../../../tools/assert.js';

export function everyRegisteredModePasses() {
  assert(modes.length > 0, 'expected at least one mode');
  for (const plugin of modes) check(plugin);
}

export function refusesAnUnknownIcon() {
  throws(() => check({ ...modes[0], icon: 'not-an-icon' }), 'expected an unknown icon to be refused');
}

export function refusesAMissingField() {
  const { id, ...noId } = modes[0];
  throws(() => check(noId), 'expected a missing id to be refused');
}
