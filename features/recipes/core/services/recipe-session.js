/* Helper, not on class diagram · what every RecipeController shares for the session: the filter on Recipe ideas, and the recipes the AI made up; never saved */
import { RecipeFilter } from '../models/RecipeFilter.js';

/**
 *   filter         the one RecipeFilter, so the ideas keep their time limit when the screen is opened again. Its prioritisedFamilyIds are
 *                  taken from cookPicks every time ideas are worked out (RecipeController.suggestRecipes)
 *   picks          the three to pick from, { recipes, madeFor, turnedDown }, or null. madeFor says which foods and time they were made for;
 *                  turnedDown is set when others were asked for: { reason, at }, so a second try doesn't count as a second refresh
 *   opened         every made-up recipe that was opened, by its id: these are offered among the ideas (sources/ai-generated)
 *   running        the promise of the ones being made now, or null, so two taps ask once and a screen opened again waits for the same ones
 *   runningFor     the foods and time it is for (whatIsAsked() in RecipeController), so other foods ask again and never see its answer
 *   runningSince   when that was asked for (Date.now()), so the loading bar goes on where it was when a screen is opened again
 *   names          names the demo has used
 *   madeUp()       every made-up recipe there is
 *   open(id)       it was opened
 *   reset()        as if the app had just started (tests; Reset demo reloads the page)
 */
export const recipeSession = {
  madeUp() {
    return [...new Map([...(this.picks?.recipes ?? []), ...this.opened.values()].map((recipe) => [recipe.recipeId, recipe])).values()];
  },
  open(recipeId) {
    const recipe = this.madeUp().find((other) => other.recipeId === recipeId);
    if (recipe) this.opened.set(recipeId, recipe);
  },
  reset() {
    Object.assign(this, { filter: new RecipeFilter(), picks: null, opened: new Map(), running: null, runningFor: null, runningSince: null, names: new Set() });
  },
};
recipeSession.reset();
