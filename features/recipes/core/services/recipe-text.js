/* Helper, not on class diagram · how recipes read on screen, ported from the prototype: the whole time, the first foods' pictures and an ingredient's amount (amtText in rp) */
import { fmtAmt, foodName, halves } from '../../../inventory/index.js';

/** The pictures at the top of the recipe and of How to cook */
const HERO_ICONS = 4;

/** The whole time: '30 min' */
export const timeText = (recipe) => `${recipe.preparationMinutes + recipe.cookingMinutes} min`;

/** An ingredient's picture */
export const iconOf = (ingredient) => ingredient.family?.iconName ?? 'cooking';

/** An ingredient's name: the food's own, or the recipe's words when they hold more, as its amount isn't known ('250 ml milk') */
export function ingredientName({ item, family, quantityKnown, displayText }) {
  return item && quantityKnown ? foodName(item, family) : displayText.charAt(0).toUpperCase() + displayText.slice(1);
}

/** The pictures of a recipe's first foods */
export const heroIcons = (recipe) => recipe.getIngredients().slice(0, HERO_ICONS).map(iconOf);

/**
 * How much of an ingredient: '300 g', '200 ml', or counted food with its weight, '×1½ · 300 g' (up to the next half).
 * grams are the scaled ones (getScaledGrams). When they are not known, what the recipe says; nothing for an amount taken down to 0.
 */
export function ingredientAmount(ingredient, grams) {
  const { item } = ingredient;
  if (ingredient.sourceQuantity === 0) return '';
  if (grams === null || !item) return [ingredient.sourceQuantity, ingredient.sourceUnit].filter(Boolean).join(' ');
  const amount = item.fromGrams(grams);
  if (item.measure !== 'unit') return fmtAmt(item.measure, amount);
  return `×${halves(Math.max(0.5, Math.ceil(amount * 2 - 1e-9) / 2))} · ${grams} g`;
}
