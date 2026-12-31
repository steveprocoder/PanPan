/* Helper, not on class diagram · tests for the goals, the log, its entries and days, how amounts read, and what recipes add up to (an unknown amount is never zero) */
import { FoodItem } from '../../../shared/catalogue/models/FoodItem.js';
import foodItems from '../../../shared/catalogue/data/foodItems.seed.js';
import { MacroEstimate } from '../models/MacroEstimate.js';
import { MacroGoal } from '../models/MacroGoal.js';
import { MacroValues } from '../models/MacroValues.js';
import { MealLogEntry } from '../models/MealLogEntry.js';
import { NutritionLog } from '../models/NutritionLog.js';
import { addedText, loggedAmount, macroLine, portionsText, roundMacros } from '../services/macro-text.js';
import { NutritionDatabase } from '../services/NutritionDatabase.js';
import { NutritionService } from '../services/NutritionService.js';
import { ownNutrition } from '../services/own-nutrition.js';
import { macrosOfGrams, portionMacros, portionOf } from '../services/portions.js';
import { deepEqual, equal, throws } from '../../../tools/assert.js';

const values = (energyKcal, proteinGrams = 0, carbohydrateGrams = 0, fatGrams = 0) => new MacroValues({ energyKcal, proteinGrams, carbohydrateGrams, fatGrams });
const listOf = ({ energyKcal, proteinGrams, carbohydrateGrams, fatGrams }) => [energyKcal, proteinGrams, carbohydrateGrams, fatGrams];
const goal = (more) => new MacroGoal({ goalId: 'goal-1', userId: 'user-1', dailyEnergyKcal: 2000, dailyProteinGrams: 130, dailyCarbohydrateGrams: 230, dailyFatGrams: 70, ...more });
const entry = (entryId, eatenAt, kcal, more) => new MealLogEntry({ entryId, eatenAt, description: 'Food', portionAmount: 1, portionUnit: 'bowl', estimateStatus: 'complete', macroSnapshot: values(kcal, 1.04).toJSON(), ...more });
const item = (itemId) => new FoodItem(foodItems.find((row) => row.itemId === itemId));
const recipe = (baseServings, ...ingredients) => ({ baseServings, getIngredients: () => ingredients });
const uses = (itemId, baseGrams) => ({ item: item(itemId), gramsKnown: true, baseGrams });

export function aGoalKnowsItsTargetsAndItsLimits() {
  deepEqual(listOf(goal().getTargets()), [2000, 130, 230, 70]);
  deepEqual(goal().validate(), []);
  equal(goal({ dailyEnergyKcal: 750 }).validate().length, 1, 'under the lowest');
  equal(goal({ dailyFatGrams: 255, dailyProteinGrams: 405 }).validate().length, 2, 'over the highest');
  equal(goal({ dailyEnergyKcal: null }).validate().length, 1, 'not set');
}

export function anEntryChangesItsPortionAndItsMeal() {
  const one = entry('a', '2026-03-02T08:10:00', 330);
  one.replacePortion(2, new MacroEstimate({ status: 'incomplete', missingInputs: ['quantity'], knownValues: values(660).toJSON() }));
  deepEqual([one.portionAmount, one.getMacroSnapshot().energyKcal, one.estimateStatus], [2, 660, 'incomplete']);
  throws(() => one.replacePortion(0, new MacroEstimate({})), 'nothing eaten');
  one.changeMealType('lunch');
  equal(one.mealType, 'lunch');
  throws(() => one.changeMealType('elevenses'), 'not a meal');
}

export function theLogAddsUpADayAndAWeek() {
  const log = new NutritionLog({ logId: 'log-1', userId: 'user-1' });
  log.addEntry(entry('late', '2026-03-02T19:10:00', 500.4));
  log.addEntry(entry('early', '2026-03-02T08:10:00', 330.4));
  log.addEntry(entry('before', '2026-02-28T23:59:00', 100, { estimateStatus: 'incomplete' }));
  equal(log.entries[0].logId, 'log-1', 'an entry belongs to its log');
  deepEqual(log.getEntriesForDate('2026-03-02').map((e) => e.entryId), ['early', 'late'], 'earliest first');
  const day = log.getDailySummary('2026-03-02');
  deepEqual([day.mealCount, day.getTotals().energyKcal, day.getTotals().proteinGrams, day.hasIncompleteEntries()], [2, 830, 2, false], 'the total is what the rows show');
  deepEqual([day.getRemaining(goal()).energyKcal, day.getRemaining(goal({ dailyEnergyKcal: 800 })).energyKcal], [1170, -30]);
  const range = log.getRangeSummaries('2026-02-28', '2026-03-02');
  deepEqual(range.map((d) => [d.summaryDate, d.getTotals().energyKcal, d.hasIncompleteEntries()]), [['2026-02-28', 100, true], ['2026-03-01', 0, false], ['2026-03-02', 830, false]]);
  equal(log.updateEntry(entry('late', '2026-03-02T20:00:00', 10)), true);
  equal(log.updateEntry(entry('nobody', '2026-03-02T20:00:00', 10)), false);
  deepEqual([log.removeEntry('early'), log.removeEntry('early'), log.getDailySummary('2026-03-02').getTotals().energyKcal], [true, false, 10]);
  deepEqual([new NutritionService().sumEntries(log.entries).mealCount, new NutritionService().sumEntries([]).getTotals().energyKcal], [2, 0]);
}

export function amountsReadAsInThePrototype() {
  const cases = [['bowl', 1, '1 bowl'], ['bowl', 1.5, '1½ bowls'], ['sandwich', 2, '2 sandwiches'], ['portion', 0.5, '½ portion'], ['2 eggs', 1, '2 eggs'], ['2 eggs', 1.5, '1½ × 2 eggs'],
    ['100 g', 1.5, '150 g'], ['100 ml', 0.5, '50 ml'], ['1 unit', 1.5, '×1½'], ['0.5 unit', 3, '×1½'], ['1 portion', 2, '2 portions'], ['100 g', 12, '1.2 kg']];
  deepEqual(cases.map(([unit, n]) => loggedAmount(unit, n)), cases.map(([, , text]) => text));
  deepEqual([0.5, 1, 1.5, 2].map(portionsText), ['½ portion', '1 portion', '1½ portions', '2 portions']);
  deepEqual([0, 1, 4].map((ago) => addedText('Banana', ago)), ['Added banana to your calories for today', 'Added banana to yesterday’s calories', 'Added banana to that day’s calories']);
  equal(macroLine(values(760.6, 69.4, 90, 13)), '761 kcal · P 69 g · C 90 g · F 13 g');
  deepEqual(listOf(roundMacros(values(106.8, 1.32, 27.6, 0.36))), [107, 1.3, 27.6, 0.4]);
}

export function anAmountIsWorkedOutFromTheRoundedPortion() {
  const nutrition = new NutritionService();
  const banana = item('item-banana');
  equal(portionOf(banana), 1);
  equal(portionMacros(banana, nutrition).getKnownValues().energyKcal, 107);
  equal(macrosOfGrams(banana, 360, nutrition).getKnownValues().energyKcal, 321, 'three times what one says, not 320');
  equal(macrosOfGrams(null, 100, nutrition).isComplete(), false);
}

export function aRecipeAddsUpItsOwnFoods() {
  const nutrition = new NutritionService();
  const pasta = recipe(2, uses('item-chicken-breast', 300), uses('item-pasta-penne', 200));
  deepEqual(listOf(nutrition.forRecipePortion(pasta, 1).getKnownValues()).map(Math.round), [608, 60, 72, 8]);
  equal(Math.round(nutrition.forCookedPortion({ recipe: pasta, servings: 6 }, 0.5).getKnownValues().energyKcal), 304, 'half of one portion, however many it was cooked for');
}

export function anUnknownAmountMakesARecipeIncompleteNotZero() {
  const nutrition = new NutritionService();
  const known = uses('item-pasta-penne', 200);
  const noGrams = nutrition.forRecipePortion(recipe(1, known, { item: item('item-garlic'), gramsKnown: false, baseGrams: null }), 1);
  deepEqual([noGrams.isComplete(), noGrams.missingInputs, noGrams.getKnownValues().energyKcal], [false, ['quantity'], 720], 'what is known still counts');
  const noFood = nutrition.forRecipePortion(recipe(1, known, { item: null, gramsKnown: false, baseGrams: null }), 1);
  deepEqual([noFood.isComplete(), noFood.missingInputs], [false, ['nutrition', 'quantity']]);
  equal(nutrition.forRecipePortion(recipe(1), 1).isComplete(), false, 'no ingredients');
}

export function yourOwnNumbersAreUsedInsteadOfTheDatabases() {
  const nutrition = new NutritionService();
  const breast = item('item-chicken-breast');
  try {
    const grams = breast.toGrams(2);
    ownNutrition.set(breast.itemId, { portion: 2, profile: { profileId: 'own', kcalPer100g: 400 / grams * 100, proteinPer100g: 1, carbohydratePer100g: 1, fatPer100g: 1 } });
    deepEqual([portionOf(breast), portionMacros(breast, nutrition).getKnownValues().energyKcal], [2, 400]);
    const fromDatabase = new NutritionService(new NutritionDatabase(null, { own: false }));
    equal(portionMacros(breast, fromDatabase, 1).getKnownValues().energyKcal, Math.round(1.65 * breast.toGrams(1)), 'what the database says is still there');
  } finally {
    ownNutrition.reset();
  }
}
