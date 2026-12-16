/* Helper, not on class diagram · public API of the expiry feature: the only file other features may import */

import { ExpiryController } from './controllers/ExpiryController.js';
import { ExpiryAlertView } from './views/ExpiryAlertView.js';

/** For Home: checkInventory(today) gives the alert about food to use soon, and sends it when it is new */
export { ExpiryController };

/** The food kept and the alerts made this session. For Home's tests, which start from a fresh one (reset()) */
export { expirySession } from './services/expiry-session.js';

/** Screens: { name, view, controller } (name: the prototype's key, SCREEN-MAP.md) */
export const routes = [{ name: 'expiring', view: ExpiryAlertView, controller: ExpiryController }];

/** No collections: alerts are kept for the session only, because V4's LocalRepository has no method to load or save them */
export const collections = {};
