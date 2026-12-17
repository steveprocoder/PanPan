/* IntroController «C» · diagram V4 · feature: intro · status: stub */
import { Controller } from '../../../core/base/Controller.js';

/**
 * Diagram: (new in V4)
 * Note on diagram: scanPlace is a MOCK, as in the prototype: it returns canned finds per place, and unsure finds ask the user to check them.
 * skip() marks setup done and keeps the demo data.
 * Links on the diagram:
 *   - - > InventoryController (dependency) adds the food and cookware found
 *   - - > MacroController (dependency) sets daily goals
 *   - - > RecipeController (dependency) saves starter recipes
 *   - - > ReelImportController (dependency) imports recipe videos
 *   - - > LocalRepository (dependency) marks setup as done
 *
 * Built in Phase 7.
 */
export class IntroController extends Controller {
  /** +start() void */
  start() {
    throw new Error('Not built yet: IntroController.start');
  }

  /** +scanPlace(String placeId) List<FoodBatch> */
  scanPlace(placeId) {
    throw new Error('Not built yet: IntroController.scanPlace');
  }

  /** +addFood(String itemId, String placeId) FoodBatch */
  addFood(itemId, placeId) {
    throw new Error('Not built yet: IntroController.addFood');
  }

  /** +setCookwareOwned(String cookwareId, bool owned) void */
  setCookwareOwned(cookwareId, owned) {
    throw new Error('Not built yet: IntroController.setCookwareOwned');
  }

  /** +setGoal(MacroGoal goal) void */
  setGoal(goal) {
    throw new Error('Not built yet: IntroController.setGoal');
  }

  /** +saveStarterRecipe(String recipeId) void */
  saveStarterRecipe(recipeId) {
    throw new Error('Not built yet: IntroController.saveStarterRecipe');
  }

  /** +importRecipeLink(String sourceUrl) Recipe */
  importRecipeLink(sourceUrl) {
    throw new Error('Not built yet: IntroController.importRecipeLink');
  }

  /** +finish() void */
  finish() {
    throw new Error('Not built yet: IntroController.finish');
  }

  /** +skip() void */
  skip() {
    throw new Error('Not built yet: IntroController.skip');
  }
}
