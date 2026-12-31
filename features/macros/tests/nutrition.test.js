/* Helper, not on class diagram · tests for the nutrition seam: values for an amount, an incomplete estimate instead of zero, and a source that can be swapped */
import { MacroValues } from '../models/MacroValues.js';
import { NutritionProfile } from '../models/NutritionProfile.js';
import { NutritionDatabase } from '../services/NutritionDatabase.js';
import { NutritionService } from '../services/NutritionService.js';
import { deepEqual, equal, throws } from '../../../tools/assert.js';

const source = (more = {}) => ({
  sourceName: 'Test',
  lookup: (item) => (item.itemId === 'known' ? { profileId: 'np', kcalPer100g: 200, proteinPer100g: 10, carbohydratePer100g: 20, fatPer100g: 4 } : null),
  isAvailable: () => true,
  ...more,
});
const service = (more) => new NutritionService(new NutritionDatabase(source(more)));

export function macroValuesAddAndScaleWithoutChangingEitherSide() {
  const a = new MacroValues({ energyKcal: 100, proteinGrams: 5, carbohydrateGrams: 10, fatGrams: 1 });
  equal(a.add(a).energyKcal, 200);
  equal(a.scale(0.5).fatGrams, 0.5);
  equal(a.energyKcal, 100, 'unchanged');
}

export function aProfileScalesToAnAmount() {
  const profile = new NutritionProfile({ profileId: 'np', kcalPer100g: 200, proteinPer100g: 10, carbohydratePer100g: 20, fatPer100g: 4 });
  const values = profile.forGrams(150);
  deepEqual([values.energyKcal, values.proteinGrams, values.carbohydrateGrams, values.fatGrams], [300, 15, 30, 6]);
}

export function aKnownFoodGivesACompleteEstimate() {
  const estimate = service().forFood({ itemId: 'known' }, 50);
  equal(estimate.isComplete(), true);
  equal(estimate.requiresReview(), false);
  equal(estimate.getKnownValues().energyKcal, 100);
}

export function whatIsMissingMakesItIncompleteNotZero() {
  const unknown = service().forFood({ itemId: 'nope' }, 50);
  deepEqual([unknown.isComplete(), unknown.missingInputs], [false, ['nutrition']]);
  deepEqual(service().forFood({ itemId: 'known' }, null).missingInputs, ['quantity']);
  deepEqual(service({ isAvailable: () => false }).forFood({ itemId: 'known' }, 50).missingInputs, ['nutrition'], 'a source that can’t be reached');
}

export function theUsdaSourceIsTheDefaultWithoutTheBackend() {
  const database = new NutritionDatabase();
  equal(database.sourceName, 'USDA FoodData Central');
  equal(database.lookup({ itemId: 'item-milk', profileId: 'np-milk' }).kcalPer100g, 50);
  equal(database.lookup({ itemId: 'x', profileId: 'toString' }), null, 'not a name every object has');
}

export function aSourceMustFollowTheContract() {
  throws(() => new NutritionDatabase(source({ lookup: undefined })), 'lookup is missing');
  throws(() => new NutritionDatabase(source({ sourceName: '' })), 'sourceName is missing');
}
