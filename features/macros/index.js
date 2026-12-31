/* Helper, not on class diagram · public API of the macros feature: the only file other features may import */

import { MacroController } from './controllers/MacroController.js';
import { MacroGoal } from './models/MacroGoal.js';
import { MealLogEntry } from './models/MealLogEntry.js';
import { NutritionLog } from './models/NutritionLog.js';
import { NutritionProfile } from './models/NutritionProfile.js';
import { NUTRITION_SOURCE } from './services/nutrition-config.js';
import { loadNutrition } from './services/DatabaseNutritionSource.js';
import { followPlate } from './services/plate-listener.js';
import { MacroDashboardView } from './views/MacroDashboardView.js';

/** Macros for an amount of a food: new NutritionService().forFood(item, grams) → MacroEstimate (the food card uses it) */
export { NutritionService } from './services/NutritionService.js';

/** What a nutrition label scan makes: new NutritionProfile({ kcalPer100g, ... }) (the label scanner uses it) */
export { NUTRITION_FIELDS, NutritionProfile } from './models/NutritionProfile.js';

/** Only what the food database says, without the person's own numbers: new NutritionDatabase(null, { own: false }) (Food macros) */
export { NutritionDatabase } from './services/NutritionDatabase.js';

/** One portion of a food, the person's own numbers first: how much it is, what it holds, and the calorie tag on My List and receipts */
export { macroTag } from './services/macro-tag.js';

/** What a tub of a cooked meal holds: mealProfile(profileId, estimate, grams) → NutritionProfile (the kitchen's meal prep uses it) */
export { mealProfile } from './services/meal-profile.js';

export { ownNutrition } from './services/own-nutrition.js';
export { portionMacros, portionOf, usualPortion } from './services/portions.js';

/** For logging: Food macros' scanned food, Home's chip, Settings' goals, the recipe's portion and Meal done */
export { MacroController };

/** The daily goals, inside Settings' Macro tracking card */
export { MacroGoalView } from './views/MacroGoalView.js';

/** A day against the goals, for Home's chip: { kcal, goal, share, over, … } */
export { totalsScene } from './services/day-scene.js';

/** What the kitchen says after food goes on the plate, which this feature logs (services/plate-listener.js): loggedWords(foodEntry(item, grams, { catalogue, nutrition })) → { text, sub } */
export { loggedWords } from './services/day-scene.js';
export { foodEntry } from './services/log-entries.js';

/** A Date as the food log holds it, in the phone's own time: '2026-03-02T18:00:00' (Make something up sends it to the backend) */
export { localTime } from './services/daily-totals.js';

/** How macros read: estimateText(estimate) { line: '761 kcal · P 69 g · C 90 g · F 13 g', note }, portionsText(1.5) '1½ portions'. showLogMessage(el, message): "Added banana to your calories…" with Undo */
export { estimateText, portionsText, roundMacros } from './services/macro-text.js';
export { showLogMessage } from './views/parts/log-message.js';

/** A row with − and +, and drawing it again without losing the focus (Food macros and Meal done use them) */
export { StepRow } from './views/parts/StepRow.js';
export { keepFocus } from './views/parts/keep-focus.js';

/** core/app.js waits for it before Home opens: the nutrition values are fetched when they come from the database. Then what goes on the plate is logged */
export async function start() {
  if (NUTRITION_SOURCE === 'database') await loadNutrition();
  followPlate();
}

/** The nutrition values everyone shares, for tools/export-seeds.mjs: { collection: async () => ({ id: record }) } */
export const sharedSeeds = {
  nutritionProfiles: async () => (await import('./services/UsdaNutritionSource.js')).allProfiles(),
};

/** Screens: { name, view, controller } (name: the prototype's key, SCREEN-MAP.md) */
export const routes = [{ name: 'macros', view: MacroDashboardView, controller: MacroController }];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). Nutrition profiles come from the nutrition source (services/nutrition-config.js); only those of the person's own meal prep are a collection, with no seed. */
export const collections = {
  macroGoals: { model: MacroGoal, seed: () => import('./data/macroGoals.seed.js') },
  nutritionLogs: { model: NutritionLog, seed: () => import('./data/nutritionLogs.seed.js') },
  mealLogEntries: { model: MealLogEntry, seed: () => import('./data/mealLogEntries.seed.js') },
  mealPrepProfiles: { model: NutritionProfile },
};
