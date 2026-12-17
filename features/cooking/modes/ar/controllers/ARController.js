/* ARController «C» · diagram V2 · feature: cooking/ar · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';

/**
 * Note on diagram: Falls back to the phone step view if AR fails.
 * Links on the diagram:
 *   ───> ARSession (association) manages
 *   - - > CookingController (dependency) shares current step
 *   - - > ARTrackingService (dependency) tracks surface
 *   - - > ARQuantityService (dependency) measures amounts
 *   - - > HeadsetSyncService (dependency) syncs headset
 */
export class ARController extends Controller {
  /** +startARGuidance(CookingSession session) ARSession */
  startARGuidance(session) {
    throw new Error('Not built yet: ARController.startARGuidance');
  }

  /** +sendToHeadset(CookingSession session) bool */
  sendToHeadset(session) {
    throw new Error('Not built yet: ARController.sendToHeadset');
  }

  /** +handleCommand(String command) void */
  handleCommand(command) {
    throw new Error('Not built yet: ARController.handleCommand');
  }

  /** +recoverTracking() bool */
  recoverTracking() {
    throw new Error('Not built yet: ARController.recoverTracking');
  }

  /** +startMeasurement(RecipeIngredient ingredient) ARQuantityEstimate */
  startMeasurement(ingredient) {
    throw new Error('Not built yet: ARController.startMeasurement');
  }

  /** +confirmMeasurement(float amount) void */
  confirmMeasurement(amount) {
    throw new Error('Not built yet: ARController.confirmMeasurement');
  }

  /** +fallbackToPhoneView() void */
  fallbackToPhoneView() {
    throw new Error('Not built yet: ARController.fallbackToPhoneView');
  }
}
