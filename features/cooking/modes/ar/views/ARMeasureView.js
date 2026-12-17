/* ARMeasureView «V» · diagram V2 · feature: cooking/ar · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ARController (association) confirms measured amount
 */
export class ARMeasureView extends View {
  /** +showTarget(float amount, String unit) void */
  showTarget(amount, unit) {
    throw new Error('Not built yet: ARMeasureView.showTarget');
  }

  /** +showRunningEstimate(ARQuantityEstimate estimate) void */
  showRunningEstimate(estimate) {
    throw new Error('Not built yet: ARMeasureView.showRunningEstimate');
  }

  /** +showTargetReached() void */
  showTargetReached() {
    throw new Error('Not built yet: ARMeasureView.showTargetReached');
  }

  /** +showApproximateWarning() void */
  showApproximateWarning() {
    throw new Error('Not built yet: ARMeasureView.showApproximateWarning');
  }

  /** +showManualFallback() void */
  showManualFallback() {
    throw new Error('Not built yet: ARMeasureView.showManualFallback');
  }
}
