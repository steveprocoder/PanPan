/* RecipeIngredient «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { RecipeIngredientSchema } from '../schema/recipe-ingredient.schema.js';

/** Scaled amounts from here up are whole grams; smaller ones keep a decimal (the prototype had steps of 5 g, which made 3 g of a spice 5 g) */
const WHOLE_FROM_G = 10;
const tenths = (grams) => Math.max(0.1, Math.round(grams * 10) / 10);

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

  /** +getScaledGrams(int baseServings, int servings) float · what the recipe says at its own servings, worked out for any other number; null when its grams are not known */
  getScaledGrams(baseServings, servings) {
    if (!this.gramsKnown) return null;
    const grams = this.baseGrams * servings / baseServings;
    return servings === baseServings || grams < WHOLE_FROM_G ? tenths(grams) : Math.round(grams);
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
