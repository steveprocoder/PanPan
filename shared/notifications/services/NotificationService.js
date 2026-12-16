/* NotificationService «M» · diagram V2 · feature: shared/notifications · status: stub */
import { check } from './notifier-contract.js';
import { makeNotifier } from './notifier-config.js';

/** The alerts that could not be delivered this session (recordFailure) */
const failures = new Set();

/**
 * Links on the diagram:
 *   - - > UserProfile (dependency) checks settings
 *
 * Sends alerts through a notification engine (notifier-config.js says which; the mock today). It is a model, so it never loads the
 * profile: whoever makes it hands it over, and what an alert says is on the alert already (ExpiryAlert.words).
 * All four methods are async, as a real engine is. Built: everything but sendTimerAlert (Phase 5).
 *
 * new NotificationService({ profile })            the engine notifier-config.js names
 * new NotificationService({ profile, engine })    another one (tests)
 */
export class NotificationService {
  #profile;
  #engine;

  constructor({ profile = null, engine = makeNotifier() } = {}) {
    this.#profile = profile;
    this.#engine = check(engine);
  }

  /** +sendPhoneAlert(ExpiryAlert alert) bool · true once it was delivered. Nothing is sent when notifications are off in Settings */
  async sendPhoneAlert(alert) {
    return this.#profile?.notificationsEnabled ? this.#send('phone', alert) : false;
  }

  /** +sendSmartwatchAlert(ExpiryAlert alert) bool · true once it was delivered. Nothing is sent when no watch is paired */
  async sendSmartwatchAlert(alert) {
    return this.#profile?.smartwatchPaired ? this.#send('watch', alert) : false;
  }

  /** +sendTimerAlert(CookingTimer timer) void */
  async sendTimerAlert(timer) {
    throw new Error('Not built yet: NotificationService.sendTimerAlert');
  }

  /** +recordFailure(String alertId) void · remembers that an alert didn't arrive. Home shows the food either way (UC2) */
  async recordFailure(alertId) {
    failures.add(alertId);
  }

  /** Deliver an alert and mark it. An alert that reached the phone stays delivered when the watch fails */
  async #send(kind, alert) {
    const { icon, title, text } = alert.words;
    const delivered = await this.#engine.notify({ kind, icon, title, text }).catch(() => false);
    if (delivered) alert.markDelivered();
    else {
      if (alert.deliveryStatus !== 'delivered') alert.markFailed();
      await this.recordFailure(alert.alertId);
    }
    return Boolean(delivered);
  }
}

/** The ids of the alerts that failed this session */
export const failedAlerts = () => [...failures];
