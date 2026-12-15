/* CookModeView «V» · diagram V4 · feature: cooking · status: stub */
import { View } from '../../../../core/base/View.js';

/**
 * Diagram: (new in V4)
 * Note on diagram: The How to cook screen. Modes come from the cooking modes that can run on this phone.
 * Links on the diagram:
 *   ───> CookingController (association) starts phone cooking
 *   ───> ARController (association) starts AR cooking
 *
 * Built in Phase 5.
 */
export class CookModeView extends View {
  /** +showModes(List<String> modeIds) void */
  showModes(modeIds) {
    throw new Error('Not built yet: CookModeView.showModes');
  }

  /** +showModeUnavailable(String modeId) void */
  showModeUnavailable(modeId) {
    throw new Error('Not built yet: CookModeView.showModeUnavailable');
  }
}
