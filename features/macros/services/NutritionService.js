/* NutritionService «M» · diagram V2 · feature: macros · status: stub */
import { MacroEstimate } from '../models/MacroEstimate.js';
import { MacroValues } from '../models/MacroValues.js';
import { NutritionDatabase } from './NutritionDatabase.js';

/**
 * Links on the diagram:
 *   - - > NutritionDatabase (dependency) looks up nutrition
 *   - - > UnitConversionService (dependency) converts quantities
 *   - - > MacroEstimate (dependency) returns values and gaps
 *
 * Built: forFood (Phase 2). The rest come in Phase 6.
 */
export class NutritionService {
  #database;

  constructor(database = new NutritionDatabase()) {
    this.#database = database;
  }

  /** +forFood(FoodItem item, float grams) MacroEstimate · incomplete (never just zero) when the food or the amount is unknown */
  forFood(item, grams) {
    const profile = this.#database.lookup(item);
    const hasGrams = typeof grams === 'number' && Number.isFinite(grams) && grams >= 0;
    const missingInputs = [profile ? null : 'nutrition', hasGrams ? null : 'quantity'].filter(Boolean);
    const known = missingInputs.length ? new MacroValues({ energyKcal: 0, proteinGrams: 0, carbohydrateGrams: 0, fatGrams: 0 }) : profile.forGrams(grams);
    return new MacroEstimate({ status: missingInputs.length ? 'incomplete' : 'complete', missingInputs, knownValues: known.toJSON() });
  }

  /** +forRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate */
  forRecipePortion(recipe, servingsEaten) {
    throw new Error('Not built yet: NutritionService.forRecipePortion');
  }

  /** +forCookedPortion(CookingSession session, float servingsEaten) MacroEstimate */
  forCookedPortion(session, servingsEaten) {
    throw new Error('Not built yet: NutritionService.forCookedPortion');
  }

  /** +sumEntries(List<MealLogEntry> entries) DailyMacroSummary */
  sumEntries(entries) {
    throw new Error('Not built yet: NutritionService.sumEntries');
  }
}
