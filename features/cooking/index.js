/* Helper, not on class diagram · public API of the cooking feature: the only file other features may import */
import { CookingController } from './core/controllers/CookingController.js';
import { CookModeView } from './core/views/CookModeView.js';
import { CookingView } from './modes/phone/views/CookingView.js';

export { modes } from './core/modes.js';

/** Screens. 'cookhow' is opened with { recipe, servings }: the Recipe its page shows, with its food and cookware filled in (the name is the prototype's key).
 * 'cook-phone' is the phone mode's route; it shows the session that is being cooked. */
export const routes = [
  { name: 'cookhow', view: CookModeView, controller: CookingController, params: { screen: 'modes' } },
  { name: 'cook-phone', view: CookingView, controller: CookingController, params: { screen: 'steps' } },
];

/** None: a cooking session and its timers last for the session only, so cookingSessions and cookingTimers are not stored (V4's LocalRepository has no operation for them) */
export const collections = {};
