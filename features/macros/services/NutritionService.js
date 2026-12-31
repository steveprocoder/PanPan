/* NutritionService «M» · diagram V2 · feature: macros · status: built */
import { MacroEstimate } from '../models/MacroEstimate.js';
import { NUTRITION_FIELDS } from '../models/NutritionProfile.js';
import { MacroValues } from '../models/MacroValues.js';
import { summaryOf, dayOf } from './daily-totals.js';
import { PARTLY_KNOWN } from './meal-profile.js';
import { macrosOfGrams } from './portions.js';
import { NutritionDatabase } from './NutritionDatabase.js';

/**
 * Links on the diagram:
 *   - - > NutritionDatabase (dependency) looks up nutrition
 *   - - > UnitConversionService (dependency) converts quantities
 *   - - > MacroEstimate (dependency) returns values and gaps
 *
 * Quantities come here in grams already: FoodItem and RecipeIngredient turn them into grams.
 */
export class NutritionService {
  #database;

  constructor(database = new NutritionDatabase()) {
    this.#database = database;
  }

  /** +forFood(FoodItem item, float grams) MacroEstimate · incomplete (never just zero) when the food, the amount or one of its values is unknown; what is known still counts */
  forFood(item, grams) {
    const profile = this.#database.lookup(item);
    const hasGrams = typeof grams === 'number' && Number.isFinite(grams) && grams >= 0;
    const unknown = profile ? Object.keys(NUTRITION_FIELDS).filter((name) => profile[NUTRITION_FIELDS[name]] == null) : ['nutrition'];
    if (profile?.dataSource === PARTLY_KNOWN) unknown.push('nutrition');
    const missingInputs = [...unknown, hasGrams ? null : 'quantity'].filter(Boolean);
    const known = profile && hasGrams ? profile.forGrams(grams) : nothing();
    return new MacroEstimate({ status: missingInputs.length ? 'incomplete' : 'complete', missingInputs, knownValues: known.toJSON() });
  }

  /**
   * +forRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate
   * From the recipe's own foods and amounts, for its baseServings. An ingredient that is no known food, or whose grams nobody knows, makes
   * it incomplete: the known ones still count, and missingInputs says what is missing. RecipeController fills in each ingredient's item.
   */
  forRecipePortion(recipe, servingsEaten) {
    const parts = recipe.getIngredients().map(({ item, gramsKnown, baseGrams }) => macrosOfGrams(item, gramsKnown ? baseGrams : null, this));
    const missingInputs = [...new Set(parts.flatMap((part) => part.missingInputs))];
    const batch = parts.reduce((sum, part) => sum.add(part.getKnownValues()), nothing());
    if (!parts.length) missingInputs.push('nutrition');
    return new MacroEstimate({
      status: missingInputs.length ? 'incomplete' : 'complete', missingInputs,
      knownValues: batch.scale(servingsEaten / (recipe.baseServings || 1)).toJSON(),
    });
  }

  /** +forCookedPortion(CookingSession session, float servingsEaten) MacroEstimate · a portion is the same however many people it was cooked for */
  forCookedPortion(session, servingsEaten) {
    return this.forRecipePortion(session.recipe, servingsEaten);
  }

  /** +sumEntries(List<MealLogEntry> entries) DailyMacroSummary · dated by the first entry */
  sumEntries(entries) {
    return summaryOf(entries.length ? dayOf(entries[0]) : null, entries);
  }
}

const nothing = () => new MacroValues({ energyKcal: 0, proteinGrams: 0, carbohydrateGrams: 0, fatGrams: 0 });
