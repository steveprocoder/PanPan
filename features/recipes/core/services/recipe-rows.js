/* Helper, not on class diagram · a Recipe model, with its ingredients and steps, from the plain row a recipe source gives */
import { Recipe } from '../models/Recipe.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';

export function recipeFromRow({ ingredients, steps, ...fields }) {
  const recipe = new Recipe(fields);
  recipe.ingredients = ingredients.map((row) => new RecipeIngredient(row));
  recipe.steps = steps.map((row) => new RecipeStep(row));
  return recipe;
}
