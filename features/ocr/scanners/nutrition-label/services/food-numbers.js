/* Helper, not on class diagram · the numbers on Food macros while they are changed: a portion of a food and what it holds, by hand or from a label (the prototype's mEdit) */
import { MEAL_PREP, amtText } from '../../../../../shared/catalogue/services/food-text.js';
import { NUTRITION_FIELDS, NutritionProfile, ownNutrition, portionMacros, portionOf, roundMacros, usualPortion } from '../../../../macros/index.js';
import { newId } from '../../../../../core/util/ids.js';

/** Calories, then the three others: how far one tap goes, and the most there can be */
const ROWS = [
  { field: 'energyKcal', label: 'Calories', unit: 'kcal', step: 10, most: 3000 }, { field: 'proteinGrams', label: 'Protein', unit: 'g', step: 1, most: 300 },
  { field: 'carbohydrateGrams', label: 'Carbs', unit: 'g', step: 1, most: 300 }, { field: 'fatGrams', label: 'Fat', unit: 'g', step: 1, most: 300 },
];
/** The portion's step (also the least it can be) and the most, by how the food is measured */
const PORTIONS = { unit: { step: 0.5, most: 20 }, ml: { step: 25, most: 2000 }, g: { step: 10, most: 2000 } };

const between = (least, most, n) => Math.max(least, Math.min(most, n));
const tenth = (n) => Math.round(n * 10) / 10;
/** Rounded as they are shown; what nobody knows stays null */
const rounded = (values) => {
  const known = roundMacros(values);
  return Object.fromEntries(ROWS.map(({ field }) => [field, values[field] == null ? null : known[field]]));
};

/** What a food holds now: { portion, values, label, mock }. label: read from its label just now. mock: from the mock engine's label */
export function numbersOf(item, nutrition, { database = false } = {}) {
  const portion = database ? usualPortion(item) : portionOf(item);
  const estimate = portionMacros(item, nutrition, portion);
  const missing = (field) => estimate.missingInputs.includes('nutrition') || estimate.missingInputs.includes(field);
  const known = estimate.getKnownValues();
  return {
    portion, label: false, mock: !database && Boolean(ownNutrition.get(item.itemId)?.mock),
    values: Object.fromEntries(ROWS.map(({ field }) => [field, missing(field) ? null : known[field]])),
  };
}

/** The numbers as a NutritionProfile, per 100 g, and back */
export function profileFrom({ portion, values }, item) {
  const by = 100 / item.toGrams(portion);
  return new NutritionProfile({
    profileId: newId('np-own'), dataSource: 'own numbers', preparationState: null,
    ...Object.fromEntries(ROWS.map(({ field }) => [NUTRITION_FIELDS[field], values[field] == null ? null : values[field] * by])),
  });
}
export function valuesFrom(profile, portion, item) {
  const by = item.toGrams(portion) / 100;
  return rounded(Object.fromEntries(ROWS.map(({ field }) => [field, profile[NUTRITION_FIELDS[field]] == null ? null : profile[NUTRITION_FIELDS[field]] * by])));
}

/** A tap on the portion's − or +: what it holds goes with it */
export function withPortion(numbers, by, item) {
  const { step, most } = PORTIONS[item.measure];
  const portion = between(step, most, Math.round((numbers.portion + by * step) * 100) / 100);
  const k = portion / numbers.portion;
  return { portion, label: false, mock: false, values: rounded(Object.fromEntries(ROWS.map((row) => [row.field, numbers.values[row.field] == null ? null : Math.min(row.most, numbers.values[row.field] * k)]))) };
}

/** A tap on one number's − or +. One that nobody knows starts from 0 */
export function withValue(numbers, field, by) {
  const { step, most } = ROWS.find((row) => row.field === field);
  return { ...numbers, label: false, mock: false, values: { ...numbers.values, [field]: between(0, most, tenth((numbers.values[field] ?? 0) + by * step)) } };
}

/** How the food and its numbers read (the prototype's me): { icon, name, sub, mock, fromLabel, portion: { text, canLess, canMore }, rows: [{ field, label, text, canLess }] } */
export function numbersScene({ portion, values, label, mock }, item, family) {
  const { step, most } = PORTIONS[item.measure];
  const prep = family.foodType === MEAL_PREP;
  const grams = item.measure === 'unit' && !prep ? ` · ${Math.round(item.toGrams(portion))} g` : '';
  return {
    icon: family.iconName, name: !prep && family.getItems().length > 1 ? `${family.familyName}, ${item.itemName}` : family.familyName,
    sub: prep ? 'Meal prep, per portion' : ownNutrition.has(item.itemId) ? 'Your numbers, per portion' : 'Assumed from the food database, per portion. Change them or scan the label',
    mock, fromLabel: label, portion: { text: amtText(item.measure, portion, prep) + grams, canLess: portion > step, canMore: portion < most },
    rows: ROWS.map((row) => ({ field: row.field, label: row.label, text: values[row.field] == null ? `– ${row.unit}` : `${values[row.field]} ${row.unit}`, canLess: values[row.field] > 0 })),
  };
}
