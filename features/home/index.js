/* Helper, not on class diagram · public API of the home feature: the only file other features may import */
import { HomeView } from './views/HomeView.js';

/** Screens: { name, view, controller }. Home has no controller on the diagram. */
export const routes = [{ name: 'home', view: HomeView }];

/** Seed files by collection. Home owns none. */
export const collections = {};
