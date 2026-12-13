/* MacroController «C» · diagram V2 · feature: macros · status: stub */
import { Controller } from '../../../core/base/Controller.js';

/**
 * Links on the diagram:
 *   ───> NutritionLog (association) manages meal entries
 *   - - > NutritionService (dependency) calculates portion macros
 *   - - > FoodCatalogue (dependency) finds foods
 *   - - > LocalRepository (dependency) loads and saves per user
 */
export class MacroController extends Controller {
  /** +loadDay(Date date) DailyMacroSummary */
  loadDay(date) {
    throw new Error('Not built yet: MacroController.loadDay');
  }

  /** +loadTrend(Date from, Date to) List<DailyMacroSummary> */
  loadTrend(from, to) {
    throw new Error('Not built yet: MacroController.loadTrend');
  }

  /** +loadGoal() MacroGoal */
  loadGoal() {
    throw new Error('Not built yet: MacroController.loadGoal');
  }

  /** +setGoal(MacroGoal goal) bool */
  setGoal(goal) {
    throw new Error('Not built yet: MacroController.setGoal');
  }

  /** +previewRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate */
  previewRecipePortion(recipe, servingsEaten) {
    throw new Error('Not built yet: MacroController.previewRecipePortion');
  }

  /** +logRecipePortion(Recipe recipe, float servingsEaten, String mealType) MealLogEntry */
  logRecipePortion(recipe, servingsEaten, mealType) {
    throw new Error('Not built yet: MacroController.logRecipePortion');
  }

  /** +logCookedPortion(CookingSession session, float servingsEaten, String mealType) MealLogEntry */
  logCookedPortion(session, servingsEaten, mealType) {
    throw new Error('Not built yet: MacroController.logCookedPortion');
  }

  /** +logFood(String itemId, float grams, String mealType) MealLogEntry */
  logFood(itemId, grams, mealType) {
    throw new Error('Not built yet: MacroController.logFood');
  }

  /** +logManualEntry(MacroValues values, String description, String mealType) MealLogEntry */
  logManualEntry(values, description, mealType) {
    throw new Error('Not built yet: MacroController.logManualEntry');
  }

  /** +editEntry(MealLogEntry entry) bool */
  editEntry(entry) {
    throw new Error('Not built yet: MacroController.editEntry');
  }

  /** +deleteEntry(String entryId) bool */
  deleteEntry(entryId) {
    throw new Error('Not built yet: MacroController.deleteEntry');
  }
}
