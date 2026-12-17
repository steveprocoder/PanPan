/* Helper, not on class diagram · public API of the settings feature: the only file other features may import */

import { SettingsController } from './controllers/SettingsController.js';
import { SettingsView } from './views/SettingsView.js';

/** Screens: { name, view, controller } (name: the prototype's key, SCREEN-MAP.md) */
export const routes = [{ name: 'settings', view: SettingsView, controller: SettingsController }];

/** Collections with their model and seed file ({ name: { model, seed } }, ARCHITECTURE.md section 4). None: the profile is in shared/user. */
export const collections = {};
