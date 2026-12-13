/* MacroEstimate «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { MacroEstimateSchema } from '../schema/macro-estimate.schema.js';

/**
 * Note on diagram: Missing quantities or nutrition data make the result incomplete, not zero.
 * Fields: MacroEstimateSchema in ../schema/macro-estimate.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) known values
 */
export class MacroEstimate extends Model {
  static schema = MacroEstimateSchema;
  static collection = 'macroEstimates';

  /** +getKnownValues() MacroValues */
  getKnownValues() {
    throw new Error('Not built yet: MacroEstimate.getKnownValues');
  }

  /** +isComplete() bool */
  isComplete() {
    throw new Error('Not built yet: MacroEstimate.isComplete');
  }

  /** +requiresReview() bool */
  requiresReview() {
    throw new Error('Not built yet: MacroEstimate.requiresReview');
  }
}
