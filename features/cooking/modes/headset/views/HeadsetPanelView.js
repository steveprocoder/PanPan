/* HeadsetPanelView «V» · diagram V2 · feature: cooking/headset · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ARController (association) sends headset commands
 */
export class HeadsetPanelView extends View {
  /** -String panelPosition */
  panelPosition = null;

  /** +showStep(RecipeStep step) void */
  showStep(step) {
    throw new Error('Not built yet: HeadsetPanelView.showStep');
  }

  /** +showIngredients(List<RecipeIngredient> items) void */
  showIngredients(items) {
    throw new Error('Not built yet: HeadsetPanelView.showIngredients');
  }

  /** +showTimer(CookingTimer timer) void */
  showTimer(timer) {
    throw new Error('Not built yet: HeadsetPanelView.showTimer');
  }

  /** +movePanel(String position) void */
  movePanel(position) {
    throw new Error('Not built yet: HeadsetPanelView.movePanel');
  }

  /** +resizePanel(float scale) void */
  resizePanel(scale) {
    throw new Error('Not built yet: HeadsetPanelView.resizePanel');
  }
}
