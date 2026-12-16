/* RecipeIngredient «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { RecipeIngredientSchema } from '../schema/recipe-ingredient.schema.js';

/** Amounts are shown, and taken, in steps of 5 g, and never less than that (the prototype's need) */
const STEP_G = 5;

const units = new UnitConversionService();

/**
 * Fields: RecipeIngredientSchema in ../schema/recipe-ingredient.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodFamily [0..* to 0..1] (association) matched family
 *   ───> FoodItem [0..* to 0..1] (association) chosen item
 *
 * family and item are those two, held in memory (RecipeController fills them in from the catalogue); the record keeps their ids.
 */
export class RecipeIngredient extends Model {
  static schema = RecipeIngredientSchema;
  static collection = 'recipeIngredients';

  family = null;
  item = null;

  /** +getScaledGrams(int baseServings, int servings) float · the grams for that many people, to the nearest 5 g, at least 5 g; null when its grams are not known */
  getScaledGrams(baseServings, servings) {
    if (!this.gramsKnown) return null;
    return Math.max(STEP_G, Math.round(this.baseGrams * servings / baseServings / STEP_G) * STEP_G);
  }

  /** +setQuantity(float quantity, String unit) void · what the recipe says, for its baseServings. Its grams are known when the unit can be turned into grams */
  setQuantity(quantity, unit) {
    this.sourceQuantity = quantity;
    this.sourceUnit = unit;
    this.quantityKnown = Number.isFinite(quantity) && quantity > 0;
    this.gramsKnown = this.quantityKnown && units.canConvertToGrams(unit, this.item);
    this.baseGrams = this.gramsKnown ? units.convert(quantity, unit, 'g', this.item) : null;
  }

  /** +selectSubstitute(FoodItem item) void · use another item of the same family instead. displayText stays as the recipe wrote it */
  selectSubstitute(item) {
    if (this.familyId && item.familyId !== this.familyId) throw new Error('A substitute comes from the same food family');
    this.familyId = item.familyId;
    this.itemId = item.itemId;
    this.item = item;
  }

  /** +needsReview() bool · the recipe doesn't say how much, or it can't be turned into grams (imported drafts) */
  needsReview() {
    return !this.quantityKnown || !this.gramsKnown;
  }
}
