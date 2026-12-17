/* CookingSession «M» · diagram V4 · feature: cooking · status: built */
import { Model } from '../../../../core/base/Model.js';
import { CookingSessionSchema } from '../schema/cooking-session.schema.js';

/**
 * Diagram: (changed in V4)
 * Fields: CookingSessionSchema in ../schema/cooking-session.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> Recipe [0..* to 1] (association) follows
 *   ◆── CookingTimer [1 to 0..*] (composition) owns
 *   ◇── ARSession [1 to 0..1] (aggregation) may use
 *   ◇── HeadsetConnection [0..* to 0..1] (aggregation) may use
 *
 * One time a recipe is cooked. It lives for the session only (services/cooking-session.js): V4's LocalRepository has no operation to
 * load or save one. recipe (with its steps and ingredients) and timers are held in memory; recipeId is the field.
 * status: 'active', 'paused' or 'done'. currentStepIndex counts from 0.
 */
export class CookingSession extends Model {
  static schema = CookingSessionSchema;
  static collection = 'cookingSessions';

  recipe = null;
  timers = [];

  /** +getCurrentStep() RecipeStep · null for a recipe with no steps */
  getCurrentStep() {
    return this.recipe?.getSteps()[this.currentStepIndex] ?? null;
  }

  /** +nextStep() bool · false on the last step */
  nextStep() {
    return this.#moveTo(this.currentStepIndex + 1);
  }

  /** +previousStep() bool · false on the first step */
  previousStep() {
    return this.#moveTo(this.currentStepIndex - 1);
  }

  /** +pause() void */
  pause() {
    if (this.status === 'active') this.status = 'paused';
  }

  /** +resume() void */
  resume() {
    if (this.status === 'paused') this.status = 'active';
  }

  /** +complete() void */
  complete() {
    this.status = 'done';
  }

  /** +getUsedIngredients() List<RecipeIngredient> · every ingredient of the recipe */
  getUsedIngredients() {
    return this.recipe?.getIngredients() ?? [];
  }

  #moveTo(index) {
    if (index < 0 || index >= (this.recipe?.steps.length ?? 0)) return false;
    this.currentStepIndex = index;
    return true;
  }
}
