/* ARSession «M» · diagram V2 · feature: cooking/ar · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { ARSessionSchema } from '../schema/ar-session.schema.js';

/**
 * Fields: ARSessionSchema in ../schema/ar-session.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── ARQuantityEstimate [1 to 0..*] (composition) measures
 */
export class ARSession extends Model {
  static schema = ARSessionSchema;
  static collection = 'arSessions';

  /** +startTracking() bool */
  startTracking() {
    throw new Error('Not built yet: ARSession.startTracking');
  }

  /** +findWorkSurface() bool */
  findWorkSurface() {
    throw new Error('Not built yet: ARSession.findWorkSurface');
  }

  /** +placeGuidance() bool */
  placeGuidance() {
    throw new Error('Not built yet: ARSession.placeGuidance');
  }

  /** +updatePanelPosition(String position) void */
  updatePanelPosition(position) {
    throw new Error('Not built yet: ARSession.updatePanelPosition');
  }

  /** +pauseTracking() void */
  pauseTracking() {
    throw new Error('Not built yet: ARSession.pauseTracking');
  }

  /** +resumeTracking() bool */
  resumeTracking() {
    throw new Error('Not built yet: ARSession.resumeTracking');
  }
}
