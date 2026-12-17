/* Helper, not on class diagram · tests for the recipe database: its source contract, a source that can be swapped or can't be reached, the sample recipes' times, timers, foods and cookware, and the seeded saved copies */
import { Recipe } from '../../../core/models/Recipe.js';
import { RecipeFilter } from '../../../core/models/RecipeFilter.js';
import { RecipeIngredient } from '../../../core/models/RecipeIngredient.js';
import { RecipeStep } from '../../../core/models/RecipeStep.js';
import savedRecipes from '../../../core/data/recipes.seed.js';
import savedIngredients from '../../../core/data/recipeIngredients.seed.js';
import savedSteps from '../../../core/data/recipeSteps.seed.js';
import database from '../source.js';
import { RecipeDatabase } from '../services/RecipeDatabase.js';
import { SampleRecipeSource } from '../services/SampleRecipeSource.js';
import { check } from '../services/recipe-source-contract.js';
import { collections } from '../../../../../core/feature-registry.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { foodName } from '../../../../inventory/index.js';
import { assert, deepEqual, equal, throws } from '../../../../../tools/assert.js';

async function kitchen() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections }).loadInventory();
}

/** The prototype's stepSecs: the first time in a step's text, in seconds, or null */
function stepSecs(text) {
  const found = /(\d+)\s*(minutes?|mins?|seconds?|secs?|hours?)/i.exec(text);
  if (!found) return null;
  const unit = found[2][0].toLowerCase();
  return Number(found[1]) * (unit === 'h' ? 3600 : unit === 's' ? 1 : 60);
}

export function aSourceNeedsEveryPartOfTheContract() {
  const source = new SampleRecipeSource({ search: '' });
  equal(check(source), source);
  for (const missing of ['sourceName', 'getAllRecipes', 'getRecipe', 'isAvailable']) {
    throws(() => check({ sourceName: 'x', getAllRecipes() {}, getRecipe() {}, isAvailable() {}, [missing]: undefined }), `${missing} is needed`);
  }
}

export async function theSourceCanBeSwapped() {
  const row = { recipeId: 'rec-toast', title: 'Toast', ingredients: [{ ingredientId: 'i1', recipeId: 'rec-toast', baseGrams: 40 }], steps: [{ stepId: 's1', recipeId: 'rec-toast', stepNumber: 1, instruction: 'Toast it.', ingredientIds: ['i1'] }] };
  const other = new RecipeDatabase({ sourceName: 'Test', getAllRecipes: async () => [row], getRecipe: async (id) => (id === row.recipeId ? row : null), isAvailable: async () => true });
  equal(other.sourceName, 'Test');
  const [recipe] = await other.getAllRecipes();
  assert(recipe instanceof Recipe && recipe.ingredients[0] instanceof RecipeIngredient && recipe.steps[0] instanceof RecipeStep, 'models, not rows');
  equal(recipe.getSteps()[0].getIngredients()[0], recipe.getIngredients()[0]);
  equal((await other.getRecipe('rec-toast')).title, 'Toast');
  equal(await other.getRecipe('rec-nothing'), null);
}

export async function offlineGivesNothing() {
  const offline = new RecipeDatabase(new SampleRecipeSource({ search: '?recipes=offline' }));
  deepEqual([await offline.isAvailable(), await offline.getAllRecipes(), await offline.getRecipe('rec-veggie-omelette')], [false, [], null]);
  equal(await new RecipeDatabase(new SampleRecipeSource({ search: '?recipes=online' })).isAvailable(), true);
}

export async function theNineSampleRecipesAreValidAndCantBeChanged() {
  const recipes = await new RecipeDatabase(new SampleRecipeSource({ search: '' })).getAllRecipes();
  deepEqual(recipes.map((recipe) => [recipe.title, recipe.preparationMinutes + recipe.cookingMinutes, recipe.baseServings]), [
    ['Chicken tomato pasta', 30, 2], ['Veggie omelette', 15, 1], ['Chicken stir-fry', 25, 2], ['BLT sandwich', 10, 1], ['Creamy mushroom pasta', 20, 2],
    ['Steak and chips', 40, 2], ['Fish with crispy potatoes', 35, 2], ['Big crunchy salad', 10, 2], ['Banana pancakes', 15, 2]], "the prototype's order, times and servings");
  for (const part of recipes.flatMap((recipe) => [recipe, ...recipe.ingredients, ...recipe.steps])) deepEqual(part.validate(), []);
  recipes[0].ingredients[0].baseGrams = 1;
  equal((await new RecipeDatabase(new SampleRecipeSource({ search: '' })).getRecipe(recipes[0].recipeId)).ingredients[0].baseGrams, 200, 'the sample itself is untouched');
}

export async function everyTimerAndStepIngredientFollowsItsInstruction() {
  const { catalogue } = await kitchen();
  for (const recipe of await new RecipeDatabase(new SampleRecipeSource({ search: '' })).getAllRecipes()) {
    const total = recipe.preparationMinutes + recipe.cookingMinutes;
    const timed = recipe.steps.reduce((sum, step) => sum + step.timerSeconds, 0) / 60;
    equal(recipe.cookingMinutes, Math.min(total, timed), `${recipe.title}: cooking time`);
    for (const step of recipe.steps) {
      const text = step.instruction.toLowerCase();
      equal(step.timerSeconds, stepSecs(step.instruction) ?? 0, step.stepId);
      const named = recipe.ingredients.filter(({ itemId, familyId }) => [catalogue.findFamily(familyId).familyName, catalogue.findItem(itemId).itemName].some((name) => text.includes(name.toLowerCase())));
      deepEqual(step.ingredientIds, named.map((ingredient) => ingredient.ingredientId), step.stepId);
    }
  }
}

export async function everyFoodAndCookwareExists() {
  const { catalogue, cookware } = await kitchen();
  for (const recipe of await new RecipeDatabase(new SampleRecipeSource({ search: '' })).getAllRecipes()) {
    for (const id of recipe.cookwareIds) assert(cookware.some((item) => item.cookwareId === id), `${recipe.title} needs an unknown ${id}`);
    for (const { itemId, familyId, displayText, sourceQuantity, baseGrams } of recipe.ingredients) {
      const item = catalogue.findItem(itemId);
      equal(item?.familyId, familyId, `${recipe.title}: ${itemId}`);
      equal(displayText, foodName(item, catalogue.findFamily(familyId)));
      equal(sourceQuantity, baseGrams);
    }
  }
}

export async function theDatabasePluginListsWhatTheFilterMatches() {
  if (!await database.isAvailable()) return; // the test page was opened with ?recipes=offline
  equal((await database.listRecipes(new RecipeFilter())).length, 9);
  deepEqual((await database.listRecipes(new RecipeFilter({ maxPreparationMinutes: 15 }))).map((recipe) => recipe.title), ['Veggie omelette', 'BLT sandwich', 'Big crunchy salad', 'Banana pancakes']);
  equal((await database.getRecipe('rec-blt-sandwich')).title, 'BLT sandwich');
}

export async function eachSeededCopyEqualsTheDatabasesRecipe() {
  const recipes = new RecipeDatabase(new SampleRecipeSource({ search: '' }));
  equal(savedRecipes.length, 2);
  for (const row of savedRecipes) {
    const recipe = await recipes.getRecipe(row.recipeId);
    deepEqual(new Recipe({ ...row, saved: false }).toJSON(), recipe.toJSON(), row.title);
    equal(row.saved, true);
    const mine = (part) => part.recipeId === row.recipeId;
    deepEqual(savedIngredients.filter(mine).map((i) => new RecipeIngredient(i).toJSON()), recipe.ingredients.map((i) => i.toJSON()), row.title);
    deepEqual(savedSteps.filter(mine).map((s) => new RecipeStep(s).toJSON()), recipe.steps.map((s) => s.toJSON()), row.title);
  }
}
