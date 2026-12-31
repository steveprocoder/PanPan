/* Helper, not on class diagram · the calorie tag on My List and Receipt summary: "~304 kcal" while it is the database's guess, "304 kcal" once it is the person's own (the prototype's macroTag) */
import { ownNutrition } from './own-nutrition.js';
import { portionMacros } from './portions.js';

/** macroTag(item, label, nutrition) → { tag, tagLabel }, or null when nobody knows the food's macros */
export function macroTag(item, label, nutrition) {
  const one = portionMacros(item, nutrition);
  if (!one.isComplete()) return null;
  const { energyKcal } = one.getKnownValues();
  const own = ownNutrition.has(item.itemId);
  return {
    tag: `${own ? '' : '~'}${energyKcal} kcal`,
    tagLabel: `Macros for ${label}: ${energyKcal} kcal a portion, ${own ? 'set by you' : 'assumed from the food database'}. Edit or scan the label`,
  };
}
