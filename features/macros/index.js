/* Helper, not on class diagram · public API of the macros feature: the only file other features may import */

import { NUTRITION_SOURCE } from './services/nutrition-config.js';
import { loadNutrition } from './services/DatabaseNutritionSource.js';

/** Macros for an amount of a food: new NutritionService().forFood(item, grams) → MacroEstimate (the food card uses it) */
export { NutritionService } from './services/NutritionService.js';

/** What a nutrition label scan makes: new NutritionProfile({ kcalPer100g, ... }) (the label scanner uses it) */
export { NutritionProfile } from './models/NutritionProfile.js';

/** core/app.js waits for it before Home opens: the nutrition values are fetched when they come from the database */
export async function start() {
  if (NUTRITION_SOURCE === 'database') await loadNutrition();
}

/** The nutrition values everyone shares, for tools/export-seeds.mjs: { collection: async () => ({ id: record }) } */
export const sharedSeeds = {
  nutritionProfiles: async () => {
    const [{ default: values }, { SampleNutritionSource }] = await Promise.all([import('./data/nutrition-sample.js'), import('./services/SampleNutritionSource.js')]);
    const sample = new SampleNutritionSource();
    return Object.fromEntries(Object.keys(values).map((profileId) => [profileId, sample.lookup({ profileId })]));
  },
};

/** Screens: { name, view, controller }. Empty until Phase 6. */
export const routes = [];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). Empty until Phase 6. Nutrition profiles have no collection: they come from the nutrition source (services/nutrition-config.js). */
export const collections = {};
