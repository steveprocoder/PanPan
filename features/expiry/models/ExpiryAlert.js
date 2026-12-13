/* ExpiryAlert «M» · diagram V2 · feature: expiry · status: stub */
import { Model } from '../../../core/base/Model.js';
import { ExpiryAlertSchema } from '../schema/expiry-alert.schema.js';

/**
 * Fields: ExpiryAlertSchema in ../schema/expiry-alert.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodBatch [0..* to 1..*] (association) concerns
 */
export class ExpiryAlert extends Model {
  static schema = ExpiryAlertSchema;
  static collection = 'expiryAlerts';

  /** +getAffectedBatches() List<FoodBatch> */
  getAffectedBatches() {
    throw new Error('Not built yet: ExpiryAlert.getAffectedBatches');
  }

  /** +markDelivered() void */
  markDelivered() {
    throw new Error('Not built yet: ExpiryAlert.markDelivered');
  }

  /** +markFailed() void */
  markFailed() {
    throw new Error('Not built yet: ExpiryAlert.markFailed');
  }

  /** +markOpened() void */
  markOpened() {
    throw new Error('Not built yet: ExpiryAlert.markOpened');
  }
}
