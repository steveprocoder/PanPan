/* Helper, not on class diagram · tests for shared/user/models/UserProfile.js: updatePreference sets the four V3 flags and nothing else, the alert period keeps its limits, and notifications and the watch go on and off */
import { UserProfile } from '../models/UserProfile.js';
import { deepEqual, equal, throws } from '../../../tools/assert.js';

export function setsEachPreferenceFlag() {
  const profile = new UserProfile({ userId: 'user-1' });
  for (const key of ['reducedMotion', 'foodCardsEnabled', 'undoPromptEnabled', 'macroTrackingEnabled']) {
    profile.updatePreference(key, true);
    equal(profile[key], true, key);
    profile.updatePreference(key, false);
    equal(profile[key], false, key);
  }
}

export function refusesOtherKeysAndNonBooleans() {
  const profile = new UserProfile({ userId: 'user-1' });
  throws(() => profile.updatePreference('expiryAlertDays', true), 'expiryAlertDays has its own method');
  throws(() => profile.updatePreference('displayName', true), 'not a preference');
  throws(() => profile.updatePreference('reducedMotion', 'yes'), 'a preference is true or false');
}

export function theAlertPeriodIs1To7Days() {
  const profile = new UserProfile({ userId: 'user-1', expiryAlertDays: 3 });
  for (const days of [1, 7]) {
    profile.setExpiryAlertDays(days);
    equal(profile.expiryAlertDays, days);
  }
  for (const bad of [0, 8, 2.5, '3', null]) throws(() => profile.setExpiryAlertDays(bad), `${bad} days`);
  equal(profile.expiryAlertDays, 7, 'a refused change changes nothing');
}

export function notificationsGoOnAndOff() {
  const profile = new UserProfile({ userId: 'user-1' });
  profile.enableNotifications(true);
  equal(profile.notificationsEnabled, true);
  profile.enableNotifications(false);
  equal(profile.notificationsEnabled, false);
  throws(() => profile.enableNotifications('yes'));
}

export function aWatchIsPairedWithItsIdAndUnpairedWithNull() {
  const profile = new UserProfile({ userId: 'user-1' });
  deepEqual([profile.pairSmartwatch('mock-watch'), profile.smartwatchPaired], [true, true]);
  deepEqual([profile.pairSmartwatch(null), profile.smartwatchPaired], [false, false]);
}
