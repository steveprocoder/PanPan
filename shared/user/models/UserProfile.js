/* UserProfile «M» · diagram V3 · feature: shared/user · status: stub */
import { Model } from '../../../core/base/Model.js';
import { UserProfileSchema } from '../schema/user-profile.schema.js';

/**
 * Diagram: (changed in V3)
 * Fields: UserProfileSchema in ../schema/user-profile.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> ExpiryAlert [1 to 0..*] (association) receives
 *   ◆── NutritionLog [1 to 0..1] (composition) owns
 *   ◆── MacroGoal [1 to 0..1] (composition) sets
 */
export class UserProfile extends Model {
  static schema = UserProfileSchema;
  static collection = 'userProfiles';

  /** +setExpiryAlertDays(int days) void */
  setExpiryAlertDays(days) {
    throw new Error('Not built yet: UserProfile.setExpiryAlertDays');
  }

  /** +enableNotifications(bool enabled) void */
  enableNotifications(enabled) {
    throw new Error('Not built yet: UserProfile.enableNotifications');
  }

  /** +pairSmartwatch(String deviceId) bool */
  pairSmartwatch(deviceId) {
    throw new Error('Not built yet: UserProfile.pairSmartwatch');
  }

  /** +pairHeadset(String deviceId) bool */
  pairHeadset(deviceId) {
    throw new Error('Not built yet: UserProfile.pairHeadset');
  }

  /** +updatePreference(String key, bool value) void */
  updatePreference(key, value) {
    throw new Error('Not built yet: UserProfile.updatePreference');
  }
}
