/* MealLogEntry «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { MealLogEntrySchema } from '../schema/meal-log-entry.schema.js';
import { MacroValues } from './MacroValues.js';

const MEAL_TYPES = ['breakfast', 'lunch', 'snack', 'dinner'];

/**
 * Note on diagram: Log the portion eaten, not the batch cooked. Saving a meal log does not deduct stock again.
 * Fields: MealLogEntrySchema in ../schema/meal-log-entry.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) stores snapshot
 *   ───> Recipe [0..* to 0..1] (association) recipe source
 *   ───> FoodItem [0..* to 0..1] (association) food source
 *   ───> CookingSession [0..* to 0..1] (association) cooked meal source
 *
 * An entry stands on its own: its name (description), amount and macros are kept in it, so it reads the same after its recipe or food has
 * gone. recipeId, itemId and sessionId only say where it came from; itemId also gives it its picture.
 * macroSnapshot holds the MacroValues of the whole amount as a plain object, not rounded.
 */
export class MealLogEntry extends Model {
  static schema = MealLogEntrySchema;
  static collection = 'mealLogEntries';

  /** +getMacroSnapshot() MacroValues */
  getMacroSnapshot() {
    return new MacroValues(this.macroSnapshot ?? {});
  }

  /** +changeMealType(String mealType) void · breakfast, lunch, snack or dinner */
  changeMealType(mealType) {
    if (!MEAL_TYPES.includes(mealType)) throw new Error(`A meal is one of ${MEAL_TYPES.join(', ')}`);
    this.mealType = mealType;
  }

  /** +replacePortion(float amount, MacroEstimate estimate) void · another number of portions, and what they hold */
  replacePortion(amount, estimate) {
    if (!(amount > 0)) throw new Error('Say how much was eaten');
    this.portionAmount = amount;
    this.macroSnapshot = estimate.getKnownValues().toJSON();
    this.estimateStatus = estimate.isComplete() ? 'complete' : 'incomplete';
  }
}
