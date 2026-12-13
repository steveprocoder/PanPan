/* NotificationService «M» · diagram V2 · feature: shared/notifications · status: stub */

/**
 * MOCK when built (ARCHITECTURE.md section 2): fakes technology the app does not have yet.
 * Links on the diagram:
 *   - - > UserProfile (dependency) checks settings
 */
export class NotificationService {
  /** +sendPhoneAlert(ExpiryAlert alert) bool */
  sendPhoneAlert(alert) {
    throw new Error('Not built yet: NotificationService.sendPhoneAlert');
  }

  /** +sendSmartwatchAlert(ExpiryAlert alert) bool */
  sendSmartwatchAlert(alert) {
    throw new Error('Not built yet: NotificationService.sendSmartwatchAlert');
  }

  /** +sendTimerAlert(CookingTimer timer) void */
  sendTimerAlert(timer) {
    throw new Error('Not built yet: NotificationService.sendTimerAlert');
  }

  /** +recordFailure(String alertId) void */
  recordFailure(alertId) {
    throw new Error('Not built yet: NotificationService.recordFailure');
  }
}
