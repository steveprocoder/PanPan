/* ReplenishmentSuggestion «M» · diagram V2 · feature: shopping · status: stub */
import { Model } from '../../../core/base/Model.js';
import { ReplenishmentSuggestionSchema } from '../schema/replenishment-suggestion.schema.js';

/**
 * Fields: ReplenishmentSuggestionSchema in ../schema/replenishment-suggestion.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodFamily [0..* to 1] (association) suggests
 */
export class ReplenishmentSuggestion extends Model {
  static schema = ReplenishmentSuggestionSchema;
  static collection = 'replenishmentSuggestions';

  /** +accept() void */
  accept() {
    throw new Error('Not built yet: ReplenishmentSuggestion.accept');
  }

  /** +dismiss() void */
  dismiss() {
    throw new Error('Not built yet: ReplenishmentSuggestion.dismiss');
  }
}
