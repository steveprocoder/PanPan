/* Helper, not on class diagram · public API of the macros feature: the only file other features may import */

import { MacroController } from './controllers/MacroController.js';
import { MacroGoal } from './models/MacroGoal.js';
import { MealLogEntry } from './models/MealLogEntry.js';
import { NutritionLog } from './models/NutritionLog.js';
import { NUTRITION_SOURCE } from './services/nutrition-config.js';
import { loadNutrition } from './services/DatabaseNutritionSource.js';
import { MacroDashboardView } from './views/MacroDashboardView.js';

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

/** Screens: { name, view, controller } (name: the prototype's key, SCREEN-MAP.md) */
export const routes = [{ name: 'macros', view: MacroDashboardView, controller: MacroController }];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). Nutrition profiles have no collection: they come from the nutrition source (services/nutrition-config.js). */
export const collections = {
  macroGoals: { model: MacroGoal, seed: () => import('./data/macroGoals.seed.js') },
  nutritionLogs: { model: NutritionLog, seed: () => import('./data/nutritionLogs.seed.js') },
  mealLogEntries: { model: MealLogEntry, seed: () => import('./data/mealLogEntries.seed.js') },
};
