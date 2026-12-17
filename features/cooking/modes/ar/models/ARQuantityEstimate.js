/* ARQuantityEstimate «M» · diagram V2 · feature: cooking/ar · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { ARQuantityEstimateSchema } from '../schema/ar-quantity-estimate.schema.js';

/**
 * Note on diagram: Stretch feature. The user confirms the estimate.
 * Fields: ARQuantityEstimateSchema in ../schema/ar-quantity-estimate.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeIngredient [0..* to 1] (association) targets
 */
export class ARQuantityEstimate extends Model {
  static schema = ARQuantityEstimateSchema;
  static collection = 'arQuantityEstimates';

  /** +addScan(float measuredVolume) void */
  addScan(measuredVolume) {
    throw new Error('Not built yet: ARQuantityEstimate.addScan');
  }

  /** +updateEstimate(float amount, float confidence) void */
  updateEstimate(amount, confidence) {
    throw new Error('Not built yet: ARQuantityEstimate.updateEstimate');
  }

  /** +isTargetReached(float tolerance) bool */
  isTargetReached(tolerance) {
    throw new Error('Not built yet: ARQuantityEstimate.isTargetReached');
  }

  /** +isApproximate(float threshold) bool */
  isApproximate(threshold) {
    throw new Error('Not built yet: ARQuantityEstimate.isApproximate');
  }

  /** +confirm(float amount) void */
  confirm(amount) {
    throw new Error('Not built yet: ARQuantityEstimate.confirm');
  }
}
