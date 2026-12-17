/* MealLogEntry «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { MealLogEntrySchema } from '../schema/meal-log-entry.schema.js';

/**
 * Note on diagram: Log the portion eaten, not the batch cooked. Saving a meal log does not deduct stock again.
 * Fields: MealLogEntrySchema in ../schema/meal-log-entry.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) stores snapshot
 *   ───> Recipe [0..* to 0..1] (association) recipe source
 *   ───> FoodItem [0..* to 0..1] (association) food source
 *   ───> CookingSession [0..* to 0..1] (association) cooked meal source
 */
export class MealLogEntry extends Model {
  static schema = MealLogEntrySchema;
  static collection = 'mealLogEntries';

  /** +getMacroSnapshot() MacroValues */
  getMacroSnapshot() {
    throw new Error('Not built yet: MealLogEntry.getMacroSnapshot');
  }

  /** +changeMealType(String mealType) void */
  changeMealType(mealType) {
    throw new Error('Not built yet: MealLogEntry.changeMealType');
  }

  /** +replacePortion(float amount, MacroEstimate estimate) void */
  replacePortion(amount, estimate) {
    throw new Error('Not built yet: MealLogEntry.replacePortion');
  }
}
