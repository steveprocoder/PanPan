/* Helper, not on class diagram · which notification engine the app sends through: 'mock' today, a real engine later (one change here) */
import { MockNotifier } from './MockNotifier.js';
import { check } from './notifier-contract.js';

/** The engine for each name NOTIFIER may give. A real engine is one new file beside MockNotifier.js and one line here. */
export const ENGINES = { mock: MockNotifier };

/** 'mock' = MockNotifier (a banner drawn inside the app). */
export const NOTIFIER = 'mock';

/** The engine NOTIFIER names, checked against the contract. NotificationService and Settings' pairing use it */
export function makeNotifier() {
  if (!ENGINES[NOTIFIER]) throw new Error(`No notification engine called '${NOTIFIER}' (shared/notifications/services/notifier-config.js)`);
  return check(new ENGINES[NOTIFIER]());
}
