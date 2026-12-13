/* NutritionService «M» · diagram V2 · feature: macros · status: stub */

/**
 * Links on the diagram:
 *   - - > NutritionDatabase (dependency) looks up nutrition
 *   - - > UnitConversionService (dependency) converts quantities
 *   - - > MacroEstimate (dependency) returns values and gaps
 */
export class NutritionService {
  /** +forFood(FoodItem item, float grams) MacroEstimate */
  forFood(item, grams) {
    throw new Error('Not built yet: NutritionService.forFood');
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
