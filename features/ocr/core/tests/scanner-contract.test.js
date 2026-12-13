/* Helper, not on class diagram · tests for features/ocr/core/scanner-contract.js: every registered scanner passes check(), and a scanner with a missing field or an unknown icon is refused */
import { check } from '../scanner-contract.js';
import { scanners } from '../scanners.js';
import { assert, throws } from '../../../../tools/assert.js';

export function everyRegisteredScannerPasses() {
  assert(scanners.length > 0, 'expected at least one scanner');
  for (const plugin of scanners) check(plugin);
}

export function refusesAnUnknownIcon() {
  throws(() => check({ ...scanners[0], icon: 'not-an-icon' }), 'expected an unknown icon to be refused');
}

export function refusesAMissingField() {
  const { id, ...noId } = scanners[0];
  throws(() => check(noId), 'expected a missing id to be refused');
}
