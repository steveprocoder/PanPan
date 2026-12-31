/* Helper, not on class diagram · tests for the USDA values: every seeded food has some, the map and the generated file agree, and what a food without a USDA match gives */
import foodItems from '../../../shared/catalogue/data/foodItems.seed.js';
import sample from '../data/nutrition-sample.js';
import usda from '../data/nutrition-usda.js';
import foods from '../data/usda-foods.js';
import { NutritionProfile } from '../models/NutritionProfile.js';
import { SampleNutritionSource } from '../services/SampleNutritionSource.js';
import { UsdaNutritionSource, allProfiles } from '../services/UsdaNutritionSource.js';
import { sharedSeeds } from '../index.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const source = new UsdaNutritionSource();
const valuesOf = ({ kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g }) => [kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g];
const profileIds = new Set(foodItems.map((item) => item.profileId));

export function everySeededFoodHasACompleteProfile() {
  const without = foodItems.filter((item) => !valuesOf(source.lookup(item) ?? {}).every(Number.isFinite));
  deepEqual(without.map((item) => item.itemId), []);
}

export function theMapAndTheGeneratedFileHoldTheSameRealFoods() {
  deepEqual(Object.keys(foods).filter((profileId) => !profileIds.has(profileId)), [], 'only foods PanPan has');
  deepEqual(Object.keys(usda), Object.keys(foods), 'run tools/import-usda.mjs after changing the map');
  assert(Object.values(foods).every(Number.isInteger));
}

export function rawChickenBreastIsUsdas() {
  const breast = source.lookup({ profileId: 'np-chicken-breast' });
  deepEqual([valuesOf(breast), breast.dataSource], [[120, 22.5, 0, 2.62], 'USDA SR Legacy 171077']);
  equal(new NutritionProfile(breast).forGrams(150).energyKcal, 180);
}

export function carbsAreWithoutFibreAsOnUkLabels() {
  equal(source.lookup({ profileId: 'np-broccoli' }).carbohydratePer100g, 4.04, '6.64 less 2.6 of fibre');
}

export function aFoodWithoutAMatchKeepsPanPansEstimate() {
  const halloumi = source.lookup({ profileId: 'np-cheese-halloumi' });
  deepEqual([valuesOf(halloumi), halloumi.dataSource], [sample['np-cheese-halloumi'], 'PanPan estimate']);
  deepEqual([source.lookup({ profileId: 'np-nothing' }), source.lookup({ profileId: 'toString' }), source.lookup({}), source.lookup(null)], [null, null, null, null]);
}

export function noValueIsImpossible() {
  const odd = Object.entries(allProfiles()).filter(([, profile]) => {
    const [kcal, ...grams] = valuesOf(profile);
    return Math.min(kcal, ...grams) < 0 || grams.reduce((sum, value) => sum + value, 0) > 101;
  });
  deepEqual(odd.map(([profileId]) => profileId), []);
}

export async function theBackendIsFilledWithTheSameValues() {
  const profiles = await sharedSeeds.nutritionProfiles();
  equal(Object.keys(profiles).length, profileIds.size);
  assert(foodItems.every((item) => JSON.stringify(profiles[item.profileId]) === JSON.stringify(source.lookup(item))));
}

export function theEstimatesAloneAreStillASource() {
  equal(new SampleNutritionSource().lookup({ profileId: 'np-chicken-breast' }).kcalPer100g, 165);
}
