/* HomeController «C» · diagram V4 · feature: home · status: built */
import { Controller } from '../../../core/base/Controller.js';
import { repository } from '../../../core/data/LocalRepository.js';
import { ExpiryController } from '../../expiry/index.js';
import { ShoppingListController } from '../../shopping/index.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';

/**
 * Diagram: (new in V4)
 * Links on the diagram:
 *   - - > ExpiryController (dependency) gets food to use soon
 *   - - > ShoppingListController (dependency) counts the active list
 *   - - > MacroController (dependency) gets today's macros · Phase 6
 *   - - > ReelImportController (dependency) offers video import · Phase 7
 *   - - > LocalRepository (dependency) reads preferences
 *
 * Asking ExpiryController for the food to use soon also sends the alert about it, when some of it is new: once as the app opens, and
 * again when more food starts going off. If that alert can't be shown, Home's chip still names the food.
 *
 * The arguments below are not on V4 (a change for the team to agree, as KitchenView's scene is):
 *   showNavigation({ macrosOn })                             macro tracking is on (My Macros shows)
 *   showExpiringItems(batches, { days, icons })              days: the alert period; icons: each batch's icon name
 *   showActiveListIndicator(null)                            no list in progress. 0 is a list with everything in the basket
 *
 * new HomeController()                                   the app's repository, with controllers of its own
 * new HomeController({ repository, expiry, shopping })   others (tests)
 */
export class HomeController extends Controller {
  #repository;
  #expiry;
  #shopping;
  #load = 0;

  constructor({ repository: repo = repository, expiry, shopping } = {}) {
    super();
    this.#repository = repo;
    this.#expiry = expiry ?? new ExpiryController({ repository: repo });
    this.#shopping = shopping ?? new ShoppingListController({ repository: repo });
  }

  /** Home opens */
  async enter() {
    await this.loadHome();
  }

  /** Back on top: the screens above may have changed anything */
  async resume() {
    await this.refreshSummary();
  }

  /** +loadHome() void · everything Home shows */
  async loadHome() {
    await this.refreshSummary();
  }

  /** +refreshSummary() void · the main buttons, the food to use soon and the list in progress, as they are now */
  async refreshSummary() {
    const load = ++this.#load;
    const [alert] = await this.#expiry.checkInventory();
    const [profile, list, catalogue] = await Promise.all([this.#repository.loadUserProfile(USER_ID), this.#shopping.loadList(), this.#repository.loadCatalogue()]);
    if (!this.view || load !== this.#load) return; // a newer refresh is on its way
    const batches = alert?.getAffectedBatches() ?? [];
    this.view.showNavigation({ macrosOn: profile.macroTrackingEnabled });
    this.view.showExpiringItems(batches, {
      days: profile.expiryAlertDays,
      icons: batches.map((batch) => catalogue.findFamily(catalogue.findItem(batch.itemId).familyId).iconName),
    });
    const inProgress = list.status === 'active' && list.entries.length > 0;
    this.view.showActiveListIndicator(inProgress ? list.entries.filter((entry) => !entry.inBasket).length : null);
  }
}
