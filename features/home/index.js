/* Helper, not on class diagram · public API of the home feature: the only file other features may import */
import { HomeView } from './views/HomeView.js';

/** Screens: { name, view, controller }. HomeController joins the route in Phase 4. */
export const routes = [{ name: 'home', view: HomeView }];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). Home owns none. */
export const collections = {};
