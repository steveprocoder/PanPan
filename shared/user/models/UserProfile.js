/* UserProfile «M» · diagram V4 · feature: shared/user · status: stub */
import { Model } from '../../../core/base/Model.js';
import { UserProfileSchema } from '../schema/user-profile.schema.js';

/**
 * Diagram: (changed in V3 and V4)
 * Fields: UserProfileSchema in ../schema/user-profile.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> ExpiryAlert [1 to 0..*] (association) receives
 *   ◆── NutritionLog [1 to 0..1] (composition) owns
 *   ◆── MacroGoal [1 to 0..1] (composition) sets
 */
/** The preference flags updatePreference may set (diagram V3). */
const PREFERENCES = ['reducedMotion', 'foodCardsEnabled', 'undoPromptEnabled', 'macroTrackingEnabled'];

/** The longest alert period (the prototype's stepper) */
export const MAX_ALERT_DAYS = 7;

export class UserProfile extends Model {
  static schema = UserProfileSchema;
  static collection = 'userProfiles';

  /** +setExpiryAlertDays(int days) void · 1 to 7 (Settings' stepper) */
  setExpiryAlertDays(days) {
    if (!Number.isInteger(days) || days < 1 || days > MAX_ALERT_DAYS) throw new Error(`The alert period is 1 to ${MAX_ALERT_DAYS} days`);
    this.expiryAlertDays = days;
  }

  /** +enableNotifications(bool enabled) void */
  enableNotifications(enabled) {
    if (typeof enabled !== 'boolean') throw new Error('Notifications are on (true) or off (false)');
    this.notificationsEnabled = enabled;
  }

  /** +pairSmartwatch(String deviceId) bool · true when a watch is paired now; null unpairs it (V4 has no operation for that). Only whether one is paired is kept */
  pairSmartwatch(deviceId) {
    this.smartwatchPaired = Boolean(deviceId);
    return this.smartwatchPaired;
  }

  /** +pairHeadset(String deviceId) bool */
  pairHeadset(deviceId) {
    throw new Error('Not built yet: UserProfile.pairHeadset');
  }

  /** +updatePreference(String key, bool value) void · one of the four V3 preference flags (Settings) */
  updatePreference(key, value) {
    if (!PREFERENCES.includes(key)) throw new Error(`'${key}' is not a preference (${PREFERENCES.join(', ')})`);
    if (typeof value !== 'boolean') throw new Error(`${key} must be true or false`);
    this[key] = value;
  }
}
