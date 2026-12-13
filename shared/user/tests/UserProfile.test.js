/* Helper, not on class diagram · tests for shared/user/models/UserProfile.js: updatePreference sets the four V3 flags and nothing else */
import { UserProfile } from '../models/UserProfile.js';
import { equal, throws } from '../../../tools/assert.js';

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
