/* HomeController «C» · diagram V4 · feature: home · status: stub */
import { Controller } from '../../../core/base/Controller.js';

/**
 * Diagram: (new in V4)
 * Links on the diagram:
 *   - - > ExpiryController (dependency) gets food to use soon
 *   - - > ShoppingListController (dependency) counts the active list
 *   - - > MacroController (dependency) gets today's macros
 *   - - > ReelImportController (dependency) offers video import
 *   - - > LocalRepository (dependency) reads preferences
 *
 * Built in Phase 4, with the first summary it gathers. Until then the home route has no controller.
 */
export class HomeController extends Controller {
  /** +loadHome() void */
  loadHome() {
    throw new Error('Not built yet: HomeController.loadHome');
  }

  /** +refreshSummary() void */
  refreshSummary() {
    throw new Error('Not built yet: HomeController.refreshSummary');
  }
}
