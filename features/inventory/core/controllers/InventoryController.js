/* InventoryController «C» · diagram V4 · feature: inventory · status: stub */
import { Controller } from '../../../../core/base/Controller.js';
import { repository } from '../../../../core/data/LocalRepository.js';
import { NutritionService } from '../../../macros/index.js';
import { tilesOf } from '../../kinds/food/services/food-tiles.js';
import { foodCardData } from '../../kinds/food/services/food-card-data.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';

/**
 * Diagram: (changed in V3 and V4)
 * Links on the diagram:
 *   ───> InventoryStore (association) manages
 *   - - > LocalRepository (dependency) loads and saves
 *   - - > UnitConversionService (dependency) validates amounts
 *   - - > FoodCatalogue (dependency) finds items
 *   - - > NutritionService (dependency) shows macros on the food card
 *   - - > ExpiryEstimationService (dependency) shortens dates when food is opened
 *
 * One controller class for every inventory screen; each open screen has its own instance. The route's params say which
 * place it shows ({ place: 'kitchen' | 'fridge' | 'cupboard' }).
 * Built: loadInventory (Phase 2, Part A). Part B builds the ones that change stock; consumeForRecipe is Phase 5.
 *
 * new InventoryController()                               the app's repository and nutrition
 * new InventoryController({ repository, nutrition })      others (tests)
 */
export class InventoryController extends Controller {
  #repository;
  #nutrition;
  #place = 'kitchen';

  constructor({ repository: repo = repository, nutrition = new NutritionService() } = {}) {
    super();
    this.#repository = repo;
    this.#nutrition = nutrition;
  }

  /** The screen opens: load the kitchen and show this route's place */
  async enter({ place = 'kitchen' } = {}) {
    this.#place = place;
    await this.loadInventory();
  }

  /** Back on top (the fridge or cupboard closed): show the kitchen as it is now */
  async resume() {
    await this.loadInventory();
  }

  /** +loadInventory() InventoryStore · loads the kitchen and, when a screen is attached, shows it */
  async loadInventory() {
    const [store, locations, profile] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
    if (store) this.view?.showKitchen?.(store.getActiveBatches(), this.#sceneOf(store, locations, profile));
    return store;
  }

  /** +addItem(String itemId, float amount, Date bestBefore, String locationId, bool opened) bool */
  addItem(itemId, amount, bestBefore, locationId, opened) {
    throw new Error('Not built yet: InventoryController.addItem');
  }

  /** +editBatch(FoodBatch batch) bool */
  editBatch(batch) {
    throw new Error('Not built yet: InventoryController.editBatch');
  }

  /** +removeBatch(String batchId) bool */
  removeBatch(batchId) {
    throw new Error('Not built yet: InventoryController.removeBatch');
  }

  /** +markUsedUp(String batchId) bool */
  markUsedUp(batchId) {
    throw new Error('Not built yet: InventoryController.markUsedUp');
  }

  /** +eatPortion(String batchId) bool */
  eatPortion(batchId) {
    throw new Error('Not built yet: InventoryController.eatPortion');
  }

  /** +consumeForRecipe(CookingSession session) bool */
  consumeForRecipe(session) {
    throw new Error('Not built yet: InventoryController.consumeForRecipe');
  }

  /** +undo(String transactionId) bool */
  undo(transactionId) {
    throw new Error('Not built yet: InventoryController.undo');
  }

  /** +setCookwareOwned(String cookwareId, bool owned) void */
  setCookwareOwned(cookwareId, owned) {
    throw new Error('Not built yet: InventoryController.setCookwareOwned');
  }

  /** +addCustomCookware(String name) CookwareItem */
  addCustomCookware(name) {
    throw new Error('Not built yet: InventoryController.addCustomCookware');
  }

  /**
   * What KitchenView draws, worked out here so the view calls no models or services:
   *   place       'kitchen', 'fridge' or 'cupboard'
   *   places      { locationId: name }, with any renamed shelves
   *   tiles       one per family per place: { id, familyId, locationId, icon, label, count, goingOff, card }
   *   families    the FoodFamily of everything in stock
   *   showCards, showMacros, showUndo   the user's preferences
   */
  #sceneOf(store, locations, profile) {
    const { catalogue } = store;
    const tiles = tilesOf(store.getActiveBatches(), catalogue);
    return {
      place: this.#place,
      places: Object.fromEntries(locations.map((location) => [location.locationId, location.locationName])),
      tiles: tiles.map((tile) => {
        const family = catalogue.findFamily(tile.familyId);
        return {
          id: tile.id,
          familyId: tile.familyId,
          locationId: tile.locationId,
          icon: family.iconName,
          label: family.familyName,
          count: tile.batches.length,
          goingOff: tile.goingOff,
          card: foodCardData({ family, batches: tile.batches, catalogue, nutrition: this.#nutrition }),
        };
      }),
      families: [...new Set(tiles.map((tile) => tile.familyId))].map((id) => catalogue.findFamily(id)),
      showCards: profile?.foodCardsEnabled ?? true,
      showMacros: profile?.macroTrackingEnabled ?? true,
      showUndo: profile?.undoPromptEnabled ?? true,
    };
  }
}
