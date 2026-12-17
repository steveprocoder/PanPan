/* Recipe «M» · diagram V4 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { RecipeSchema } from '../schema/recipe.schema.js';

/**
 * Diagram: (changed in V4)
 * Note on diagram: Imported drafts may be incomplete. Confirm at least one ingredient and one ordered step before saving.
 * Fields: RecipeSchema in ../schema/recipe.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── RecipeIngredient [1 to 0..*] (composition) contains
 *   ◆── RecipeStep [1 to 0..*] (composition) contains
 *   ◇── CookwareItem [0..* to 0..*] (aggregation) needs
 *
 * Its parts are held in memory, not in its own record: ingredients and steps (each record stores its recipeId; LocalRepository and
 * RecipeDatabase fill them in) and cookware (RecipeController fills it in from the kitchen, by cookwareIds).
 */
export class Recipe extends Model {
  static schema = RecipeSchema;
  static collection = 'recipes';

  ingredients = [];
  steps = [];
  cookware = [];

  /** +getIngredients() List<RecipeIngredient> · in the recipe's order */
  getIngredients() {
    return [...this.ingredients];
  }

  /** +getSteps() List<RecipeStep> · in step order, each with the recipe's own ingredients it uses, so a substitute shows there too */
  getSteps() {
    const byId = new Map(this.ingredients.map((ingredient) => [ingredient.ingredientId, ingredient]));
    for (const step of this.steps) step.ingredients = step.ingredientIds.map((id) => byId.get(id)).filter(Boolean);
    return [...this.steps].sort((a, b) => a.stepNumber - b.stepNumber);
  }

  /** +getCookware() List<CookwareItem> · what it needs, owned or not */
  getCookware() {
    return [...this.cookware];
  }

  /** +setBaseServings(int servings) void · how many people its amounts are written for: a whole number, at least 1 */
  setBaseServings(servings) {
    if (!Number.isInteger(servings) || servings < 1) throw new Error('A recipe serves at least 1');
    this.baseServings = servings;
  }

  /** +setSaved(bool saved) void */
  setSaved(saved) {
    this.saved = Boolean(saved);
  }
}
