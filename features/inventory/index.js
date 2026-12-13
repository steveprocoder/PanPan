/* Helper, not on class diagram · public API of the inventory feature: the only file other features may import */
export { kinds } from './core/kinds.js';

/** Screens: { name, view, controller }. Empty until Phase 2. */
export const routes = [];

/** Collections with their model and seed file: { foodBatches: { model: FoodBatch, seed: () => import('./kinds/food/data/foodBatches.seed.js') } }. Empty until seed data is ported. */
export const collections = {};
