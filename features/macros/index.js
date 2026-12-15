/* Helper, not on class diagram · public API of the macros feature: the only file other features may import */

/** Macros for an amount of a food: new NutritionService().forFood(item, grams) → MacroEstimate (the food card uses it) */
export { NutritionService } from './services/NutritionService.js';

/** Screens: { name, view, controller }. Empty until Phase 6. */
export const routes = [];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). Empty until Phase 6. Nutrition profiles have no collection: they come from the nutrition source (services/nutrition-config.js). */
export const collections = {};
