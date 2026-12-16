/* Helper, not on class diagram · what every RecipeController shares for the session: the filter on Recipe ideas; never saved */
import { RecipeFilter } from '../models/RecipeFilter.js';

/**
 *   filter     the one RecipeFilter, so the ideas keep their time limit when the screen is opened again. Its prioritisedFamilyIds are
 *              taken from cookPicks every time ideas are worked out (RecipeController.suggestRecipes)
 *   reset()    as if the app had just started (tests; Reset demo reloads the page)
 */
export const recipeSession = {
  filter: new RecipeFilter(),
  reset() {
    this.filter = new RecipeFilter();
  },
};
