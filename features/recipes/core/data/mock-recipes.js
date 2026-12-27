/* Helper, not on class diagram · mock recipes for the backend's two mock accounts (backend/mock_accounts.py): the test account's own, and Mia's public ones, which everyone sees */
import foodItems from '../../../../shared/catalogue/data/foodItems.seed.js';
import { FoodItem } from '../../../../shared/catalogue/models/FoodItem.js';
import { Recipe } from '../models/Recipe.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';

/**
 * foods   [item id, how much, in the item's own measure], or the words for what isn't in the catalogue
 * steps   [what to do, its timer in minutes (0 for none), the numbers of the foods it uses, from 1]
 * Ids start with 'own-', as every recipe a person makes does (own-recipes.js).
 */
function make(id, { foods = [], steps = [], minutes = 20, ...fields }) {
  const recipeId = `own-mock-${id}`;
  const recipe = new Recipe({ recipeId, sourceType: 'own', baseServings: 2, preparationMinutes: 0, cookingMinutes: minutes, saved: true, isMine: true, ...fields });
  recipe.ingredients = foods.map((food, i) => {
    const ingredient = new RecipeIngredient({ ingredientId: `${recipeId}-i${i + 1}`, recipeId, displayText: food });
    if (typeof food === 'string') return ingredient;
    const [itemId, amount] = food;
    ingredient.item = new FoodItem(foodItems.find((item) => item.itemId === itemId));
    Object.assign(ingredient, { itemId, familyId: ingredient.item.familyId, displayText: ingredient.item.itemName });
    ingredient.setQuantity(amount, ingredient.item.measure);
    return ingredient;
  });
  recipe.steps = steps.map(([instruction, timer, uses], i) => new RecipeStep({
    stepId: `${recipeId}-s${i + 1}`, recipeId, stepNumber: i + 1, instruction, timerSeconds: timer * 60, ingredientIds: uses.map((n) => `${recipeId}-i${n}`),
  }));
  return recipe;
}

/** Under Mine for the test account: two private ones, and a link that isn't filled in */
export const testRecipes = [
  make('noodles-link', { title: 'Garlic noodles', sourceType: 'tiktok', sourceUrl: 'https://www.tiktok.com/tag/garlicnoodles' }),
  make('cheesy-beans', { title: 'Cheesy beans potato', minutes: 60, cookwareIds: ['cw-oven', 'cw-microwave'],
    foods: [['item-potato-baking', 2], ['item-beans', 1], ['item-cheese-cheddar', 75], ['item-butter', 25]],
    steps: [['Prick the potatoes and bake for 50 minutes until crisp.', 50, [1]], ['Heat the beans for 2 minutes.', 2, [2]], ['Split the potatoes, then add butter, beans and cheese.', 0, [1, 2, 3, 4]]] }),
  make('garlic-spinach-pasta', { title: 'Garlic spinach pasta', minutes: 15, cookwareIds: ['cw-saucepan', 'cw-frying-pan', 'cw-hob'],
    foods: [['item-pasta-penne', 200], ['item-spinach', 1], ['item-garlic', 0.5], ['item-cheese-parmesan', 25], 'a pinch of chilli flakes'],
    steps: [['Boil the pasta for 10 minutes. Keep a cup of the water.', 10, [1]], ['Fry the garlic for 1 minute, then wilt the spinach.', 1, [2, 3]], ['Toss it all together with the parmesan, chilli and a splash of the water.', 0, [1, 4, 5]]] }),
];

/** Under Everyone for every account */
export const miaRecipes = [
  make('honey-oats', { title: 'Honey banana oats', minutes: 10, baseServings: 1, isPublic: true, cookwareIds: ['cw-saucepan', 'cw-hob'],
    foods: [['item-oats', 0.5], ['item-banana', 1], ['item-honey', 25], '250 ml milk'],
    steps: [['Simmer the oats in the milk for 5 minutes, stirring.', 5, [1, 4]], ['Slice the banana on top and drizzle with honey.', 0, [2, 3]]] }),
  make('tomato-soup', { title: 'Tomato soup', minutes: 25, isPublic: true, cookwareIds: ['cw-saucepan', 'cw-blender', 'cw-hob'],
    foods: [['item-tomato-tinned', 2], ['item-onion-brown', 1], ['item-garlic', 0.5], ['item-butter', 25], '1 vegetable stock cube'],
    steps: [['Fry the onion and garlic in the butter for 5 minutes.', 5, [2, 3, 4]], ['Add the tomatoes, the stock cube and a tin of water. Simmer for 15 minutes.', 15, [1, 5]], ['Blend until smooth.', 0, []]] }),
  make('spring-onion-eggs', { title: 'Spring onion eggs', minutes: 10, isPublic: true, cookwareIds: ['cw-frying-pan', 'cw-hob'],
    foods: [['item-eggs', 4], ['item-onion-spring', 1], ['item-butter', 25]],
    steps: [['Beat the eggs and slice the spring onion.', 0, [1, 2]], ['Melt the butter, fry the onion for 1 minute, then stir in the eggs until just set.', 1, [1, 2, 3]]] }),
];
