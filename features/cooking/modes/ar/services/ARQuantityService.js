/* ARQuantityService «M» · diagram V2 · feature: cooking/ar · status: stub */

/**
 * MOCK when built (ARCHITECTURE.md section 2): fakes technology the app does not have yet.
 * Links on the diagram:
 *   - - > ARQuantityEstimate (dependency) creates
 */
export class ARQuantityService {
  /** +estimateVolume(List<String> frames) float */
  estimateVolume(frames) {
    throw new Error('Not built yet: ARQuantityService.estimateVolume');
  }

  /** +toAmount(float volume, FoodItem item, String unit) float */
  toAmount(volume, item, unit) {
    throw new Error('Not built yet: ARQuantityService.toAmount');
  }

  /** +combineScans(List<float> estimates) float */
  combineScans(estimates) {
    throw new Error('Not built yet: ARQuantityService.combineScans');
  }

  /** +confidence(List<String> frames) float */
  confidence(frames) {
    throw new Error('Not built yet: ARQuantityService.confidence');
  }

  /** +canMeasure(FoodItem item) bool */
  canMeasure(item) {
    throw new Error('Not built yet: ARQuantityService.canMeasure');
  }
}
