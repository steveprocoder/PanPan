/* Helper, not on class diagram · works out what the food card says about some batches of one family, as plain text and numbers (the prototype's info in renderVals) */
import { NutritionService } from '../../../../macros/index.js';
import { OFF_DAYS } from './food-tiles.js';
import { MEAL_PREP, amtText, halves, useByText } from './food-text.js';

/** The use-by bar is full at this many days left, and never shorter than 8% until the food expires */
const BAR_DAYS = 14;
const BAR_MIN = 8;

/**
 * foodCardData({ family, batches, catalogue, nutrition }) → the food card's data
 *   family      the FoodFamily
 *   batches     its batches, soonest to expire first (the first one leads the card)
 *   catalogue   the FoodCatalogue
 *   nutrition   the NutritionService (macros feature); left out, one of its own, so a feature with no line to macros on the diagram can show cards
 * Returns { icon, title, type, qty, expiry, days, barPct, locationId, portion, macros, extras, eat }:
 *   portion and macros are null when the food's nutrition is not known; extras are the FoodBatch fields marked card: true;
 *   eat is how much of the first batch the card's Eat button takes.
 */
export function foodCardData({ family, batches, catalogue, nutrition = new NutritionService() }) {
  const lead = batches[0];
  const item = catalogue.findItem(lead.itemId);
  const prep = family.foodType === MEAL_PREP;
  const several = family.getItems().length > 1;
  const days = lead.daysUntilExpiry();
  const eat = Math.min(portionOf(item), lead.amount);
  return {
    icon: family.iconName,
    title: family.familyName,
    type: family.foodType,
    qty: batches.length === 1
      ? amtText(item.measure, lead.amount, prep) + (several ? ' ' + item.itemName : '')
      : batches.length + (prep ? ' tubs' : ' items'),
    expiry: days === null ? 'No date' : useByText(days) + (days >= 0 && days <= OFF_DAYS ? ', use soon' : ''),
    days,
    barPct: days === null ? 100 : days < 0 ? 0 : Math.max(BAR_MIN, Math.min(100, Math.round(days / BAR_DAYS * 100))),
    locationId: lead.locationId,
    ...portionMacros(item, prep, nutrition),
    extras: cardFields(lead),
    eat: item.measure === 'unit' && !prep ? halves(eat) : amtText(item.measure, eat, prep),
  };
}

/** One portion: 1 unit, or 100 g or ml (meal prep: 1 portion) */
export function portionOf(item) {
  return item.measure === 'unit' ? 1 : 100;
}

/** Macros for one portion, rounded as the prototype's mRound and the card's own rounding */
function portionMacros(item, prep, nutrition) {
  const amount = portionOf(item);
  const estimate = nutrition.forFood(item, item.toGrams(amount));
  if (!estimate.isComplete()) return { portion: null, macros: null };
  const known = estimate.getKnownValues();
  return {
    portion: amtText(item.measure, amount, prep) + ', ' + Math.round(known.energyKcal) + ' kcal',
    macros: [['Protein', known.proteinGrams], ['Carbs', known.carbohydrateGrams], ['Fat', known.fatGrams]]
      .map(([label, grams]) => ({ label, value: gramsText(grams) })),
  };
}

const tenths = (n) => Math.round(n * 10) / 10;
const gramsText = (n) => (tenths(n) >= 10 ? Math.round(tenths(n)) : tenths(n)) + ' g';

/** Fields marked card: true in the FoodBatch schema, so a new datapoint reaches the card with its one schema line */
function cardFields(batch) {
  const schema = batch.constructor.schema;
  return Object.keys(schema)
    .filter((name) => schema[name].card && batch[name] !== null && batch[name] !== undefined && batch[name] !== '')
    .map((name) => ({ label: label(name), value: batch[name] === true ? 'Yes' : batch[name] === false ? 'No' : String(batch[name]) }));
}

/** 'shopName' → 'Shop name' */
function label(name) {
  const words = name.replace(/([A-Z])/g, ' $1').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
