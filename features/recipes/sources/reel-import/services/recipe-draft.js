/* Helper, not on class diagram · the recipe on Check recipe: what the screen shows of it, what its buttons change, and what it still needs (dft in the prototype's renderVals) */
import { fmtAmt, foodName, halves, nextAmount } from '../../../../inventory/index.js';
import { RecipeIngredient } from '../../../core/models/RecipeIngredient.js';
import { RecipeStep } from '../../../core/models/RecipeStep.js';
import { newPartId } from '../../../core/services/own-recipes.js';

export const TITLE_MAX = 40;
export const NAME_MAX = 30;
export const STEP_MAX = 500;
const TYPED_MAX = 60;
const SUGGESTIONS = 4;
const SERVES = { min: 1, max: 12, step: 1 };
const MINUTES = { min: 5, max: 600, step: 5 };

/** What stops it being saved as a finished recipe, in words, or null */
export function problemWith(draft, name) {
  const needs = [!draft.ingredients.length && 'an ingredient', !draft.steps.some((step) => step.instruction?.trim()) && 'a step'].filter(Boolean);
  if (needs.length) return `Add ${needs.join(' and ')} first`;
  if (draft.isPublic && !name.trim()) return 'Add your name, or make it private';
  if (draft.isPublic && name.includes('@')) return 'Everyone will see your name, so don’t use an email';
  return null;
}

/** The first + on an amount that isn't known: one, 10 of what comes in small packs (spices, baking powder), else 100 */
const SMALL_PACK = 200;
const firstOf = (item) => (item.measure === 'unit' ? 1 : item.usualPackSize < SMALL_PACK ? 10 : 100);

/** Its amount, 0 when the person took it down to nothing ("to taste"), or null when nobody has said */
const amountOf = ({ quantityKnown, sourceQuantity }) => (quantityKnown || sourceQuantity === 0 ? sourceQuantity : null);
export const hasNoAmount = (ingredient) => Boolean(ingredient.item) && amountOf(ingredient) === null;

/** What its amount is in: the food's own measure, or g or ml for counted food a recipe weighs (14 g of oil) */
const measureOf = ({ item, sourceUnit }) => (item?.measure === 'unit' && ['g', 'ml'].includes(sourceUnit) ? sourceUnit : item?.measure);

/**
 * Puts what was read from its link (AIRecipeService.extractRecipeDraft) in a draft that has no ingredients and steps yet. What wasn't
 * said stays as it was. The parts get ids of the draft: newPartId says why.
 */
export function fillDraft(draft, read) {
  const { title, baseServings, preparationMinutes, cookingMinutes, cookwareIds, ingredients, steps } = read;
  if (title) draft.title = title;
  if (baseServings) draft.setBaseServings(baseServings);
  if (preparationMinutes || cookingMinutes) Object.assign(draft, { preparationMinutes: preparationMinutes ?? 0, cookingMinutes: cookingMinutes ?? 0 });
  const { recipeId } = draft;
  const ids = new Map(ingredients.map(({ ingredientId }) => [ingredientId, newPartId(draft)]));
  for (const ingredient of ingredients) Object.assign(ingredient, { recipeId, ingredientId: ids.get(ingredient.ingredientId) });
  for (const step of steps) Object.assign(step, { recipeId, stepId: newPartId(draft), ingredientIds: step.ingredientIds.map((id) => ids.get(id)) });
  Object.assign(draft, { cookwareIds, ingredients, steps });
}

/** Nothing has been filled in, so reading its link can't overwrite anything */
export const isEmpty = (draft) => !draft.ingredients.length && !draft.steps.some((step) => step.instruction?.trim());

export function draftScene(draft, name) {
  return {
    title: draft.title ?? '', isPublic: draft.isPublic, name, problem: problemWith(draft, name),
    serves: stepper(draft.baseServings, SERVES, String(draft.baseServings)),
    minutes: stepper(minutesOf(draft), MINUTES, `${minutesOf(draft)} min`),
    rows: draft.ingredients.map((ingredient) => {
      const { item, family } = ingredient;
      const amount = amountOf(ingredient);
      const measure = measureOf(ingredient);
      return {
        id: ingredient.ingredientId, icon: family?.iconName ?? 'cooking', label: item ? foodName(item, family) : ingredient.displayText,
        counted: Boolean(item), missing: hasNoAmount(ingredient), atLeast: !amount,
        amount: amount === null ? '?' : measure === 'unit' ? `×${halves(amount)}` : fmtAmt(measure, amount),
      };
    }),
    steps: draft.steps.map(({ stepId, instruction }) => ({ id: stepId, text: instruction ?? '' })),
  };
}

const minutesOf = (draft) => draft.preparationMinutes + draft.cookingMinutes;
const stepper = (value, { min, max }, text) => ({ text, atLeast: value <= min, atMost: value >= max });
const stepped = (value, { min, max, step }, by) => Math.min(max, Math.max(min, value + by * step));

/** draft() gives the open Recipe; changed() shows it again. Ids are the ingredients' and steps' own */
export function draftActions({ draft, catalogue, setName, changed }) {
  const act = (change) => (...args) => {
    change(draft(), ...args);
    changed();
  };
  const add = (recipe, fields) => {
    const ingredient = new RecipeIngredient({ ingredientId: newPartId(recipe), recipeId: recipe.recipeId, ...fields });
    ingredient.item = catalogue.findItem(ingredient.itemId);
    ingredient.family = catalogue.findFamily(ingredient.familyId);
    recipe.ingredients.push(ingredient);
  };
  return {
    search: (text) => catalogue.search(text).slice(0, SUGGESTIONS).map((item) => {
      const family = catalogue.findFamily(item.familyId);
      return { itemId: item.itemId, icon: family.iconName, label: foodName(item, family) };
    }),
    setTitle: act((recipe, text) => { recipe.title = text.slice(0, TITLE_MAX) || null; }),
    setServes: act((recipe, by) => recipe.setBaseServings(stepped(recipe.baseServings, SERVES, by))),
    setMinutes: act((recipe, by) => Object.assign(recipe, { preparationMinutes: 0, cookingMinutes: stepped(minutesOf(recipe), MINUTES, by) })),
    setPublic: act((recipe, on) => { recipe.isPublic = on; }),
    setName: act((recipe, text) => setName(text)),
    addFood: act((recipe, itemId) => {
      const item = catalogue.findItem(itemId);
      if (!recipe.ingredients.some((other) => other.itemId === itemId)) add(recipe, { itemId, familyId: item.familyId, displayText: item.itemName });
    }),
    /** Something the catalogue doesn't have, kept in the person's own words: '1 tsp vanilla' */
    addTyped: act((recipe, text) => add(recipe, { displayText: text.trim().slice(0, TYPED_MAX) })),
    changeAmount: act((recipe, id, by) => {
      const ingredient = recipe.ingredients.find((other) => other.ingredientId === id);
      const amount = amountOf(ingredient);
      const measure = measureOf(ingredient);
      ingredient.setQuantity(amount === null ? firstOf(ingredient.item) : nextAmount(amount, by, measure), measure);
    }),
    removeIngredient: act((recipe, id) => { recipe.ingredients = recipe.ingredients.filter((other) => other.ingredientId !== id); }),
    addStep: act((recipe) => recipe.steps.push(new RecipeStep({ stepId: newPartId(recipe), recipeId: recipe.recipeId, stepNumber: recipe.steps.length + 1, instruction: '' }))),
    setStep: act((recipe, id, text) => { recipe.steps.find((step) => step.stepId === id).instruction = text.slice(0, STEP_MAX); }),
    moveStepUp: act((recipe, id) => {
      const at = recipe.steps.findIndex((step) => step.stepId === id);
      if (at > 0) recipe.steps.splice(at - 1, 0, ...recipe.steps.splice(at, 1));
    }),
    removeStep: act((recipe, id) => { recipe.steps = recipe.steps.filter((step) => step.stepId !== id); }),
  };
}
