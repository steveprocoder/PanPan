/* Helper, not on class diagram · tests for other people's public recipes: read once a minute, kept when the connection goes, and bad ones left out */
import { PublicRecipes } from '../services/PublicRecipes.js';
import { deepEqual, equal } from '../../../../../tools/assert.js';

const row = (recipeId, fields = {}) => ({ recipeId, title: recipeId, creatorName: 'Sam', baseServings: 2, preparationMinutes: 0, cookingMinutes: 10, cookwareIds: [],
  ingredients: [{ ingredientId: `${recipeId}-i`, recipeId, displayText: 'salt' }], steps: [{ stepId: `${recipeId}-s`, recipeId, stepNumber: 1, instruction: 'Stir', ingredientIds: [] }], ...fields });

function given(...answers) {
  const kit = { time: 0, asked: 0 };
  kit.recipes = new PublicRecipes({ now: () => kit.time, api: async () => {
    const answer = answers[Math.min(kit.asked, answers.length - 1)];
    kit.asked += 1;
    if (answer instanceof Error) throw answer;
    return answer;
  } });
  kit.ids = async () => (await kit.recipes.getAllRecipes()).map((recipe) => recipe.recipeId);
  return kit;
}

export async function theListIsAskedForAgainAfterAMinute() {
  const kit = given([row('own-a')], [row('own-b'), row('own-a')], new Error('offline'));
  kit.time = 1000;
  deepEqual((await Promise.all([kit.ids(), kit.ids()])).concat([await kit.ids()]), [['own-a'], ['own-a'], ['own-a']]);
  equal(kit.asked, 1);
  kit.time = 70_000;
  deepEqual(await kit.ids(), ['own-b', 'own-a']);
  kit.time = 140_000;
  deepEqual(await kit.ids(), ['own-b', 'own-a'], 'the last ones, when the connection has gone');
  equal(await kit.recipes.isAvailable(), true);
}

export async function aRecipeWithAFieldOfTheWrongKindIsLeftOut() {
  const bad = [row('own-1', { title: 5 }), row('own-2', { baseServings: 0 }), row('own-3', { cookwareIds: 'pan' }), row('own-4', { baseServings: null })];
  const badPart = row('own-5');
  badPart.ingredients[0].baseGrams = 'lots';
  deepEqual(await given([...bad, badPart, row('own-ok')]).ids(), ['own-ok']);
}

export async function theDemoHasNone() {
  equal(await new PublicRecipes({ api: null }).isAvailable(), false);
  equal(await given(new Error('offline')).recipes.isAvailable(), false);
}
