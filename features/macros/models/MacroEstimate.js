/* MacroEstimate «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { MacroValues } from './MacroValues.js';
import { MacroEstimateSchema } from '../schema/macro-estimate.schema.js';

/**
 * Note on diagram: Missing quantities or nutrition data make the result incomplete, not zero.
 * Fields: MacroEstimateSchema in ../schema/macro-estimate.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) known values
 *
 * status is 'complete' or 'incomplete'; missingInputs says what is missing ('nutrition', 'quantity').
 * knownValues holds the MacroValues as a plain object.
 */
export class MacroEstimate extends Model {
  static schema = MacroEstimateSchema;
  static collection = 'macroEstimates';

  /** +getKnownValues() MacroValues */
  getKnownValues() {
    return new MacroValues(this.knownValues ?? {});
  }

  /** +isComplete() bool */
  isComplete() {
    return this.status === 'complete' && this.missingInputs.length === 0;
  }

  /** +requiresReview() bool */
  requiresReview() {
    return !this.isComplete();
  }
}
