/* CookingView «V» · diagram V2 · feature: cooking/phone · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> CookingController (association) navigates steps and timers
 *   ───> MacroController (association) logs confirmed portion eaten
 */
export class CookingView extends View {
  /** +showStep(RecipeStep step) void */
  showStep(step) {
    throw new Error('Not built yet: CookingView.showStep');
  }

  /** +showProgress(int current, int total) void */
  showProgress(current, total) {
    throw new Error('Not built yet: CookingView.showProgress');
  }

  /** +showStepIngredients(List<RecipeIngredient> items) void */
  showStepIngredients(items) {
    throw new Error('Not built yet: CookingView.showStepIngredients');
  }

  /** +showTimer(CookingTimer timer) void */
  showTimer(timer) {
    throw new Error('Not built yet: CookingView.showTimer');
  }

  /** +showSourceReference(String url, int timestampSeconds) void */
  showSourceReference(url, timestampSeconds) {
    throw new Error('Not built yet: CookingView.showSourceReference');
  }

  /** +showCompletion() void */
  showCompletion() {
    throw new Error('Not built yet: CookingView.showCompletion');
  }

  /** +showLogMealPrompt(CookingSession session) void */
  showLogMealPrompt(session) {
    throw new Error('Not built yet: CookingView.showLogMealPrompt');
  }
}
