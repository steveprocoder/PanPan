/* Helper, not on class diagram · tests for the recipe models: scaling, substitutes, steps, what a match reports, the filter, and a new datapoint on Recipe in one schema line */
import { FoodItem } from '../../../../shared/catalogue/models/FoodItem.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { IngredientAvailability } from '../models/IngredientAvailability.js';
import { Recipe } from '../models/Recipe.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeMatch } from '../models/RecipeMatch.js';
import { RecipeStep } from '../models/RecipeStep.js';
import { deepEqual, equal, throws } from '../../../../tools/assert.js';

const pasta = (values = {}) => new RecipeIngredient({ ingredientId: 'i1', recipeId: 'r1', familyId: 'fam-pasta', itemId: 'item-pasta-penne', baseGrams: 200, quantityKnown: true, gramsKnown: true, ...values });
const item = (itemId, familyId, measure = 'g', gramsPerUnit = null) => new FoodItem({ itemId, familyId, itemName: itemId, measure, gramsPerUnit });

export function amountsAreTheRecipesOwnAndScaleWithServings() {
  equal(pasta().getScaledGrams(2, 2), 200);
  equal(pasta().getScaledGrams(2, 3), 300);
  equal(pasta({ baseGrams: 25 }).getScaledGrams(2, 1), 13, '12.5 g to a whole gram');
  equal(pasta({ baseGrams: 25 }).getScaledGrams(2, 3), 38, '37.5 g');
  equal(pasta({ baseGrams: 12.5 }).getScaledGrams(2, 2), 12.5, 'as the recipe says');
  equal(pasta({ baseGrams: 2.6 }).getScaledGrams(4, 4), 2.6, 'a spice stays small');
  equal(pasta({ baseGrams: 8 }).getScaledGrams(3, 1), 2.7, 'small amounts keep a decimal');
  equal(pasta({ gramsKnown: false }).getScaledGrams(2, 2), null);
}

export function aQuantityIsKnownInGramsWhenItsUnitCanBeConverted() {
  const ingredient = pasta();
  ingredient.setQuantity(0.5, 'kg');
  deepEqual([ingredient.sourceQuantity, ingredient.sourceUnit, ingredient.baseGrams, ingredient.needsReview()], [0.5, 'kg', 500, false]);
  ingredient.setQuantity(2, 'unit');
  deepEqual([ingredient.baseGrams, ingredient.quantityKnown, ingredient.gramsKnown, ingredient.needsReview()], [null, true, false, true], 'two of what?');
  ingredient.item = item('item-eggs', 'fam-pasta', 'unit', 60);
  ingredient.setQuantity(2, 'unit');
  equal(ingredient.baseGrams, 120);
  ingredient.setQuantity(null, 'a pinch');
  deepEqual([ingredient.quantityKnown, ingredient.needsReview()], [false, true]);
}

export function aSubstituteComesFromTheSameFamily() {
  const ingredient = pasta({ displayText: 'Pasta (penne)' });
  const spaghetti = item('item-pasta-spaghetti', 'fam-pasta');
  ingredient.selectSubstitute(spaghetti);
  deepEqual([ingredient.itemId, ingredient.displayText], ['item-pasta-spaghetti', 'Pasta (penne)']);
  equal(ingredient.item, spaghetti);
  throws(() => ingredient.selectSubstitute(item('item-rice-basmati', 'fam-rice')));
}

export function aRecipeGivesItsStepsInOrderWithTheirIngredients() {
  const recipe = new Recipe({ recipeId: 'r1' });
  recipe.ingredients = [pasta(), pasta({ ingredientId: 'i2', itemId: 'item-eggs', familyId: 'fam-eggs' })];
  recipe.steps = [
    new RecipeStep({ stepId: 's2', stepNumber: 2, ingredientIds: ['i2', 'gone'], timerSeconds: 0 }),
    new RecipeStep({ stepId: 's1', stepNumber: 1, ingredientIds: ['i1'], timerSeconds: 600 }),
  ];
  const [first, second] = recipe.getSteps();
  deepEqual([first.stepId, second.stepId], ['s1', 's2']);
  equal(first.getIngredients()[0], recipe.ingredients[0], 'the same ingredient, not a copy');
  deepEqual(second.getIngredients().map((i) => i.ingredientId), ['i2']);
  deepEqual([first.hasTimer(), second.hasTimer(), first.hasSourceTimestamp()], [true, false, false]);
  equal(new RecipeStep({ videoTimestampSeconds: 0 }).hasSourceTimestamp(), true, 'the very start of the video counts');
  recipe.ingredients[0].item = item('item-pasta-penne', 'fam-pasta');
  recipe.ingredients[1].item = item('item-eggs', 'fam-eggs', 'unit', 60);
  deepEqual([first.needsMeasuring(), second.needsMeasuring()], [true, false], 'grams are measured, eggs are counted');
}

export function servingsAndSavedAreChecked() {
  const recipe = new Recipe({ recipeId: 'r1', baseServings: 2 });
  recipe.setBaseServings(4);
  equal(recipe.baseServings, 4);
  for (const wrong of [0, 1.5, '2']) throws(() => recipe.setBaseServings(wrong));
  equal(recipe.saved, false);
  recipe.setSaved(true);
  equal(recipe.saved, true);
  recipe.cookware = [{ cookwareId: 'cw-hob' }];
  equal(recipe.getCookware().length, 1);
}

export function aMatchSortsItsIngredientsByStatus() {
  const spaghetti = item('item-pasta-spaghetti', 'fam-pasta');
  const match = new RecipeMatch({ matchId: 'match-r1-2', recipeId: 'r1' });
  match.availabilities = ['HAVE', 'PARTIAL', 'MISSING', 'UNVERIFIED'].map((status, i) => new IngredientAvailability({ matchId: 'match-r1-2', ingredientId: `i${i}`, status }));
  match.availabilities[0].substitute = spaghetti;
  const ids = (list) => list.map((availability) => availability.ingredientId);
  equal(match.isFullyAvailable(), false);
  deepEqual(ids(match.getAvailableIngredients()), ['i0']);
  deepEqual(ids(match.getShortfalls()), ['i1', 'i2'], 'confirmed shortfalls only');
  deepEqual(ids(match.getUnverifiedIngredients()), ['i3']);
  deepEqual(match.getSubstitutions(), [spaghetti]);
  match.availabilities = match.availabilities.slice(0, 1);
  equal(match.isFullyAvailable(), true);
}

export function theTimeFilterUsesTheWholeTimeAndClearKeepsThePicks() {
  const recipe = new Recipe({ recipeId: 'r1', preparationMinutes: 10, cookingMinutes: 20 });
  const filter = new RecipeFilter({ prioritisedFamilyIds: ['fam-milk'] });
  equal(filter.matches(recipe), true, 'no limit');
  filter.maxPreparationMinutes = 15;
  equal(filter.matches(recipe), false, '10 minutes to prepare, 30 in all');
  filter.maxPreparationMinutes = 30;
  equal(filter.matches(recipe), true);
  Object.assign(filter, { mealType: 'Dinner', dietaryPreferences: ['Vegetarian'] });
  filter.clear();
  deepEqual([filter.mealType, filter.maxPreparationMinutes, filter.dietaryPreferences, filter.prioritisedFamilyIds], [null, null, [], ['fam-milk']]);
}

/** A new datapoint is one line (CLAUDE.md rule 7): a test-only Recipe whose schema gains one line, spiciness */
class TestRecipe extends Recipe {
  static schema = { ...Recipe.schema, spiciness: { type: 'int', default: 0 } }; // the one new line
}

export async function aNewDatapointOnRecipeIsOneSchemaLine() {
  const none = { seed: async () => ({ default: [] }) };
  const collections = {
    recipes: { model: TestRecipe, seed: async () => ({ default: [{ recipeId: 'r1', saved: true, spiciness: 3 }, { recipeId: 'r2', saved: true }] }) },
    recipeIngredients: { model: RecipeIngredient, ...none },
    recipeSteps: { model: RecipeStep, ...none },
  };
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const [second, first] = await repository.loadSavedRecipes();
  deepEqual([first.spiciness, second.spiciness], [3, 0], 'from the seed, or the default');
  second.spiciness = 2;
  await repository.saveRecipe(second);
  equal((await repository.loadSavedRecipes())[0].spiciness, 2, 'and saved');
}
