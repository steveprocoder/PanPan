/* ReplenishmentSuggestion «M» · diagram V2 · feature: shopping · status: built */
import { Model } from '../../../core/base/Model.js';
import { ReplenishmentSuggestionSchema } from '../schema/replenishment-suggestion.schema.js';

/**
 * Fields: ReplenishmentSuggestionSchema in ../schema/replenishment-suggestion.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodFamily [0..* to 1] (association) suggests
 *
 * Worked out each time by ShoppingListController.generateSuggestions() and never saved: V4's LocalRepository has no method for them.
 * Ids are readable: 'sug-ran-out-fam-honey'. accepted means the food is on the list.
 */
export class ReplenishmentSuggestion extends Model {
  static schema = ReplenishmentSuggestionSchema;
  static collection = 'replenishmentSuggestions';

  /** +accept() void */
  accept() {
    this.accepted = true;
  }

  /** +dismiss() void */
  dismiss() {
    this.accepted = false;
  }
}
