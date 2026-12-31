/* Helper, not on class diagram · seed rows for mealLogEntries: breakfast today and the six days before it (the prototype's seedLog) */
import { inDays } from '../../../core/data/seed-helpers.js';

/** What was eaten: [itemId (its picture), description, portionUnit, kcal, protein, carbs, fat] */
const FOODS = {
  B1: ['item-cereal', 'Cereal and milk', 'bowl', 330, 13, 60, 5],
  B2: ['item-eggs', 'Eggs on toast', '2 eggs', 420, 24, 32, 20],
  B3: ['item-yoghurt', 'Yoghurt and banana', 'bowl', 250, 12, 40, 5],
  L1: ['item-bread', 'Chicken sandwich', 'sandwich', 480, 35, 48, 14],
  L2: ['item-pasta-penne', 'Pasta salad', 'bowl', 520, 18, 80, 14],
  L3: ['item-tomato-tinned', 'Tomato soup and bread', 'bowl', 380, 10, 62, 9],
  D1: ['item-prep-chicken-stir-fry', 'Chicken stir-fry', 'portion', 580, 56, 73, 7],
  D2: ['item-beef-steak', 'Steak and chips', 'portion', 780, 52, 60, 36],
  D3: ['item-fish', 'Fish with crispy potatoes', 'portion', 540, 38, 52, 18],
  S1: ['item-apple', 'Apple', 'apple', 95, 0.5, 25, 0.3],
  S2: ['item-biscuits', 'Biscuits', '3 biscuits', 210, 3, 28, 10],
  S3: ['item-banana', 'Banana', 'banana', 105, 1.3, 27, 0.4],
};
/** Today first */
const DAYS = [['B1'], ['B1', 'L1', 'D2', 'S2'], ['B2', 'L2', 'D1', 'S1'], ['B3', 'L3', 'D3', 'S3', 'S2'], ['B1', 'L1', 'D1', 'S2'], ['B2', 'L2', 'D2'], ['B1', 'L3', 'D3', 'S1']];
/** The first letter says which meal: [mealType, hour]. The minutes keep a day's foods in order */
const MEALS = { B: ['breakfast', '08'], L: ['lunch', '13'], S: ['snack', '16'], D: ['dinner', '19'] };

export default DAYS.flatMap((foods, daysAgo) => foods.map((key, at) => {
  const [itemId, description, portionUnit, energyKcal, proteinGrams, carbohydrateGrams, fatGrams] = FOODS[key];
  const [mealType, hour] = MEALS[key[0]];
  return {
    entryId: `meal-seed-${daysAgo}-${at}`, logId: 'log-1', mealType, description, eatenAt: `${inDays(-daysAgo)}T${hour}:${10 + at}:00`,
    portionAmount: 1, portionUnit, entrySource: mealType === 'dinner' ? 'cooked' : 'food', estimateStatus: 'complete', itemId,
    macroSnapshot: { energyKcal, proteinGrams, carbohydrateGrams, fatGrams },
  };
}));
