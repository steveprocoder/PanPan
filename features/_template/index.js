/* Helper, not on class diagram · TEMPLATE: public API of a new feature. Copy features/_template/ to features/<name>/, then add one import line for it to core/feature-registry.js */

// Export here only what other features may use (controllers, models), as they are built.

/** Screens: { name, view, controller }. */
export const routes = [];

/** Collections with their model and seed file: { things: { model: Thing, seed: () => import('./data/things.seed.js') } }. */
export const collections = {};
