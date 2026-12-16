/* NotificationService «M» · diagram V2 · feature: shared/notifications · status: built */
import { check } from './notifier-contract.js';
import { makeNotifier } from './notifier-config.js';

/** A timer alert's step reads up to this long; a longer one is cut to CUT_TO characters and … (the prototype's timer label) */
const LONGEST_STEP = 42;
const CUT_TO = 40;

/** The alerts that could not be delivered this session (recordFailure) */
const failures = new Set();

/**
 * Links on the diagram:
 *   - - > UserProfile (dependency) checks settings
 *
 * Sends alerts through a notification engine (notifier-config.js says which; the mock today). It is a model, so it never loads the
 * profile: whoever makes it hands it over, and what an alert says is on the alert already (ExpiryAlert.words).
 * All four methods are async, as a real engine is.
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

  /**
   * +sendTimerAlert(CookingTimer timer) void · "Time’s up", with the step it was for (timer.step, a RecipeStep)
   * The user started it, so it doesn't depend on the notifications setting, which is for food going off.
   */
  async sendTimerAlert(timer) {
    const { stepNumber, instruction } = timer.step;
    const text = `Step ${stepNumber}: ${instruction.length > LONGEST_STEP ? instruction.slice(0, CUT_TO) + '…' : instruction}`;
    const delivered = await this.#engine.notify({ kind: 'timer', icon: 'timer', title: 'Time’s up', text }).catch(() => false);
    if (!delivered) await this.recordFailure(timer.timerId);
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
