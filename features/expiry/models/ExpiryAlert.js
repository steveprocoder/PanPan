/* ExpiryAlert «M» · diagram V2 · feature: expiry · status: built */
import { Model } from '../../../core/base/Model.js';
import { ExpiryAlertSchema } from '../schema/expiry-alert.schema.js';

/**
 * Fields: ExpiryAlertSchema in ../schema/expiry-alert.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodBatch [0..* to 1..*] (association) concerns
 *
 * ExpiryController fills these in memory (they are not fields of the record):
 *   batches   the FoodBatches of batchIds that are still to use soon, soonest first
 *   words     { icon, title, text }, what the notification says (services/alert-text.js)
 * Alerts live for the session only (services/expiry-session.js): V4's LocalRepository has no method to load or save them.
 */
export class ExpiryAlert extends Model {
  static schema = ExpiryAlertSchema;
  static collection = 'expiryAlerts';

  batches = [];
  words = null;

  /** +getAffectedBatches() List<FoodBatch> · the food it is about that is still to use soon */
  getAffectedBatches() {
    return [...this.batches];
  }

  /** +markDelivered() void */
  markDelivered() {
    this.deliveryStatus = 'delivered';
  }

  /** +markFailed() void */
  markFailed() {
    this.deliveryStatus = 'failed';
  }

  /** +markOpened() void · the user has seen the food it is about */
  markOpened() {
    this.opened = true;
  }
}
