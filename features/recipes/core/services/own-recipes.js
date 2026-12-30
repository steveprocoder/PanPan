/* Helper, not on class diagram · the recipes people make themselves, and the ones the AI makes up: starting one, ids nobody else has, and when one is finished */
import { Recipe } from '../models/Recipe.js';

/** What a new recipe starts with (the prototype's saveDraft) */
const SERVES = 2;
const MINUTES = 20;

/** A new, empty, private recipe. It counts as saved, so LocalRepository.loadSavedRecipes() gives it back. sourceType is 'own', or where its link goes (recipe-link.js) */
export function newRecipe({ sourceUrl = null, sourceType = 'own', title = null } = {}) {
  return new Recipe({
    recipeId: `own-${randomText(16)}`, title, sourceType, sourceUrl, baseServings: SERVES, preparationMinutes: 0, cookingMinutes: MINUTES, saved: true, isMine: true,
  });
}

/** A new, empty recipe the AI makes up. It isn't the person's own, and it is only kept once it gets a heart */
export function newGeneratedRecipe({ title = null } = {}) {
  return new Recipe({ recipeId: `ai-${randomText(16)}`, title, sourceType: 'generated', baseServings: SERVES, saved: false, isMine: false });
}

/** An id for one of its ingredients or steps. It starts with the recipe's id: the backend shows others no part that doesn't */
export const newPartId = (recipe) => `${recipe.recipeId}-${randomText(8)}`;

/** It can be cooked (V4's note: at least one ingredient and one step). Until then it stays under Mine and nobody else sees it */
export const isFinished = (recipe) => recipe.ingredients.length > 0 && recipe.steps.length > 0;

/** Random, not counted up from the time as newId() is: public recipes from every account meet in one list */
function randomText(length) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (byte) => (byte % 36).toString(36)).join('');
}
