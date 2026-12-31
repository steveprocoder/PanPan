/* Helper, not on class diagram · the food about to be logged on My Macros: from the search or a scanned label (the prototype's mScan), or typed in (mNew) */
import { MEAL_PREP, amtText, foodName } from '../../../shared/catalogue/services/food-text.js';
import { MacroEstimate } from '../models/MacroEstimate.js';
import { NUTRITION_FIELDS, NutritionProfile } from '../models/NutritionProfile.js';
import { loggedAmount, macroLine, roundMacros } from './macro-text.js';
import { ownNutrition } from './own-nutrition.js';
import { portionMacros, portionOf } from './portions.js';

/** "How much" goes in half portions, from ½ to 10 */
export const LEAST = 0.5;
const MOST = 10;

/** A food from the catalogue, one portion of it */
export function foundFood(item, { catalogue, nutrition }) {
  const family = catalogue.findFamily(item.familyId);
  const portion = portionOf(item);
  const one = portionMacros(item, nutrition);
  const prep = family.foodType === MEAL_PREP;
  const each = item.measure === 'unit' && portion === 1 ? 'each' : `per ${amtText(item.measure, portion, prep)}`;
  return {
    itemId: item.itemId, icon: family.iconName, name: foodName(item, family), portions: 1, mock: false, one,
    portionUnit: `${portion} ${prep ? 'portion' : item.measure}`,
    per: `${ownNutrition.has(item.itemId) ? '' : '~'}${one.getKnownValues().energyKcal} kcal ${each}`,
  };
}

/**
 * A packaged food whose label was read ('ocr:label-read'), one serving of it. A label that says no serving is taken per 100 g. Its picture is
 * the one of the catalogue food it is most like (itemId), or the list
 */
export function labelFood({ itemId, name, unit, servingGrams, mock, ...values }, catalogue) {
  const profile = new NutritionProfile(values);
  const missingInputs = Object.keys(NUTRITION_FIELDS).filter((field) => profile[NUTRITION_FIELDS[field]] == null);
  const one = new MacroEstimate({ status: missingInputs.length ? 'incomplete' : 'complete', missingInputs, knownValues: roundMacros(profile.forGrams(servingGrams || 100)).toJSON() });
  const item = itemId ? catalogue.findItem(itemId) : null;
  return {
    label: true, itemId: item?.itemId ?? null, icon: item ? catalogue.findFamily(item.familyId).iconName : 'list', name: name || 'Food', portions: 1, mock: Boolean(mock), one,
    portionUnit: servingGrams ? unit || 'portion' : '100 g',
    per: `From the label: ${one.getKnownValues().energyKcal} kcal ${servingGrams ? `a ${unit || 'portion'}` : 'per 100 g'}`,
  };
}

/** Half a portion less or more */
export const stepped = (portions, by) => Math.max(LEAST, Math.min(MOST, portions + by));

/** What the card shows: { icon, name, per, mock, amount, total, canLess, missing }. missing names what nobody knows; a food nobody knows at all has no numbers to show */
export function aboutScene({ icon, name, per, mock, portions, portionUnit, one }) {
  const missing = one.missingInputs;
  return {
    icon, name, mock, per: missing.length ? '' : per, amount: loggedAmount(portionUnit, portions), canLess: portions > LEAST,
    total: missing.includes('nutrition') ? '' : macroLine(one.getKnownValues().scale(portions)), missing,
  };
}

/** The most that can be typed in, so a slip of the finger can't fill the day */
const MOST_KCAL = 10000;
const MOST_GRAMS = 1000;

/**
 * A number as it was typed. A comma before each group of three digits marks thousands ('1,500'), any other one is a decimal point ('210,5').
 * Nothing typed is 0; null when it isn't a number from 0 up
 */
function typedNumber(text) {
  const typed = String(text).trim();
  if (!typed) return 0;
  const plain = /^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(typed) ? typed.replaceAll(',', '') : typed.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}

/** What was typed in the Type card, { name, energyKcal, proteinGrams, ... } as text → { description, values, ready }. Ready once it has a name, more than 0 kcal and nothing that isn't a number */
export function typedFood({ name, ...numbers }) {
  const said = name.trim();
  const values = Object.fromEntries(Object.entries(numbers).map(([field, text]) => [field, typedNumber(text)]));
  return { description: said.charAt(0).toUpperCase() + said.slice(1), values, ready: Boolean(said) && values.energyKcal > 0 && Object.entries(values).every(([field, n]) => n !== null && n <= (field === 'energyKcal' ? MOST_KCAL : MOST_GRAMS)) };
}
