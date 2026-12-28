/* ShoppingListController «C» · diagram V2 · feature: shopping · status: built */
import { Controller } from '../../../core/base/Controller.js';
import { repository } from '../../../core/data/LocalRepository.js';
import { router } from '../../../core/router.js';
import { FoodMatchingService } from '../../../shared/catalogue/services/FoodMatchingService.js';
import { foodCardData, foodName, placeText } from '../../inventory/index.js';
import { NutritionService } from '../../macros/index.js';
import { MAX_PACKS, ShoppingListEntry } from '../models/ShoppingListEntry.js';
import { changeList, currentList } from '../services/current-list.js';
import { entryForFamily, entryOfFamily, fillEntry } from '../services/entries.js';
import { familyOfSuggestion, suggestionsFor } from '../services/suggestions.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';

/**
 * Links on the diagram:
 *   ───> ShoppingList (association) manages
 *   - - > InventoryStore (dependency) checks stock
 *   - - > ReplenishmentSuggestion (dependency) creates
 *   - - > LocalRepository (dependency) loads and saves
 *   - - > InventoryController (dependency) adds bought items · through Scan my receipt and Confirm shop (offerInventoryUpdate)
 *
 * One controller class for both shopping screens; each open screen has its own instance. The route's params say which:
 *   { screen: 'day' }            Shopping Day: what to suggest, and the draft's picks
 *   { screen: 'list', make }     My List: the active list. make turns the draft into it (Make shopping list)
 * Every change goes through services/current-list.js and emits 'shopping:changed' { reason }, and open screens load again when they hear it.
 *
 * V4 has no operation to make a list, take an entry off it or delete it. They are done with what there is:
 *   make      enter({ make: true })
 *   take off  editEntry(entry) with packCount 0
 *   delete    editEntry with packCount 0 for every entry; a list that loses its last entry is completed
 *
 * The second argument of the view's show methods, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is):
 *   Shopping Day   { locked, count, tiles, chips, showCards, showMacros, search, actions }
 *     tiles     { suggestionId: FoodTile's tile }, each with its food card (null for food that has run out: there is nothing to describe)
 *     chips     [{ entryId, icon, label }]: typed and searched food, and picked food that has no tile on the screen
 *     search(text)   the best 4 foods: [{ itemId, icon, label }]
 *   My List        { rows, actions }
 *     rows      { entryId: { icon, label, packs, bought, tag, tagLabel } }
 *
 * new ShoppingListController()                             the app's repository
 * new ShoppingListController({ repository, nutrition })    others (tests)
 */
export class ShoppingListController extends Controller {
  #repository;
  #nutrition;
  #screen = null;
  #list = null;
  #load = 0;

  constructor({ repository: repo = repository, nutrition = new NutritionService() } = {}) {
    super();
    this.#repository = repo;
    this.#nutrition = nutrition;
  }

  /** The screen opens. make: the draft becomes the active list, if it has anything on it (nothing happens when a list is active already) */
  async enter({ screen = 'day', make = false } = {}) {
    this.#screen = screen;
    if (make) {
      await changeList(this.#repository, 'made', (list) => {
        if (list.status !== 'draft' || !list.entries.length) return false;
        list.status = 'active';
      });
    }
    await this.loadList();
  }

  /** Back on top: show the list and the kitchen as they are now */
  async resume() {
    await this.loadList();
  }

  /** +loadList() ShoppingList · the current list (a new empty draft if there is none), shown when a screen is attached */
  async loadList() {
    const load = ++this.#load;
    const list = await currentList(this.#repository);
    if (!this.view) return list;
    const [store, locations, profile] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
    if (load !== this.#load) return list; // a newer load is on its way
    this.#list = list;
    if (this.#screen === 'list') this.#showMyList(list, store.catalogue, profile);
    else {
      const suggestions = suggestionsFor(store, list);
      this.view.showSuggestions?.(suggestions, this.#dayScene(suggestions, list, store, locations, profile));
    }
    return list;
  }

  /**
   * +addMissingIngredients(RecipeMatch match) int · how many foods were added
   * An entry for each food there isn't enough of: the recipe's own item, in shop packs. When another item of its family is standing in,
   * all of it is bought, not only the rest. Words PanPan has no food for go on as typed. Food already on the list gets no second entry (its packs go up if the recipe needs more).
   * A draft becomes the active list with its picks, so they aren't lost (the prototype's addMissingToList).
   */
  async addMissingIngredients(match) {
    const shortfalls = [...match.getShortfalls(), ...match.getUnverifiedIngredients().filter(({ ingredient }) => !ingredient.familyId)];
    if (!shortfalls.length) return 0;
    let added = 0;
    await changeList(this.#repository, 'recipe', (list, catalogue) => {
      const [before, entriesBefore, statusBefore] = [packsOn(list), list.entries.length, list.status];
      for (const { ingredient: { item, displayText }, substitute, requiredGrams, shortfallGrams } of shortfalls) {
        const packCount = !item ? 1 : Math.min(MAX_PACKS, item.packsNeeded(item.fromGrams(substitute ? requiredGrams : shortfallGrams)));
        list.addOrMerge(fillEntry(new ShoppingListEntry({ ...(item ? { itemId: item.itemId } : { displayName: displayText }), packCount, entrySource: 'recipe' }), catalogue));
      }
      list.status = 'active';
      added = list.entries.length - entriesBefore;
      return packsOn(list) !== before || list.status !== statusBefore;
    });
    return added;
  }

  /**
   * +addManualEntry(ShoppingListEntry entry) void
   * Food from the search (an itemId), typed food (a displayName), or food that was binned (entrySource 'binned'). Its name, group
   * and amount come from the catalogue. Food that is already on the list changes nothing.
   */
  async addManualEntry(entry) {
    if (!entry.itemId && !String(entry.displayName ?? '').trim()) return;
    await changeList(this.#repository, 'add', (list, catalogue) => {
      const before = packsOn(list);
      list.addOrMerge(fillEntry(entry, catalogue));
      return packsOn(list) !== before;
    });
  }

  /** +editEntry(ShoppingListEntry entry) void · saves a changed number of packs (or amount). 0 packs takes it off the list */
  async editEntry(entry) {
    await changeList(this.#repository, entry.packCount === 0 ? 'remove' : 'edit', (list) => {
      const saved = list.entries.find((other) => other.entryId === entry.entryId);
      if (!saved) return false;
      if (entry.packCount === 0) list.removeEntry(entry.entryId);
      else if (entry.packCount !== saved.packCount) saved.updatePackCount(entry.packCount);
      else if (entry.amount !== saved.amount) saved.updateAmount(entry.amount);
      else return false;
    });
  }

  /** +generateSuggestions() List<ReplenishmentSuggestion> · Shopping Day's three rows, worked out from the kitchen now (never saved) */
  async generateSuggestions() {
    const [store, list] = await Promise.all([this.#repository.loadInventory(), currentList(this.#repository)]);
    return suggestionsFor(store, list);
  }

  /** +respondToSuggestion(String id, bool accepted) void · puts the food on Shopping Day's draft, or takes it off. An active list is left alone */
  async respondToSuggestion(id, accepted) {
    const familyId = familyOfSuggestion(id);
    await changeList(this.#repository, accepted ? 'add' : 'remove', (list, catalogue) => {
      const entry = entryOfFamily(list, familyId);
      if (list.status !== 'draft' || Boolean(entry) === Boolean(accepted)) return false;
      if (entry) list.removeEntry(entry.entryId);
      else {
        const wanted = entryForFamily(familyId, 'suggestion', catalogue);
        if (!wanted) return false;
        list.addOrMerge(wanted);
      }
    });
  }

  /** +markBought(String entryId, bool bought) void · in the basket, or out of it again */
  async markBought(entryId, bought) {
    await changeList(this.#repository, 'bought', (list) => {
      const entry = list.entries.find((other) => other.entryId === entryId);
      if (!entry || entry.inBasket === bought) return false;
      entry.markBought(bought);
    });
  }

  /** +offerInventoryUpdate() void · opens Scan receipt: Confirm shop there puts the bought food in the kitchen and ends the list */
  async offerInventoryUpdate() {
    await router.go('scan-receipt');
  }

  #showMyList(list, catalogue, profile) {
    if (list.status !== 'active') {
      this.view.showEmptyMessage?.();
      return;
    }
    const macroOn = profile?.macroTrackingEnabled ?? true;
    this.view.showList?.(list, {
      rows: Object.fromEntries(list.entries.map((entry) => [entry.entryId, this.#row(entry, catalogue, macroOn)])),
      actions: {
        less: (entryId) => this.#step(entryId, -1),
        more: (entryId) => this.#step(entryId, 1),
        deleteList: () => this.#deleteList(),
      },
    });
    this.view.showGroupedEntries?.(list.getGroupedEntries());
    this.view.showBasketProgress?.(list.getBoughtEntries().length, list.entries.length);
  }

  #dayScene(suggestions, list, store, locations, profile) {
    const { catalogue } = store;
    const places = Object.fromEntries(locations.map((location) => [location.locationId, location.locationName]));
    const locked = list.status === 'active';
    const shown = new Set(suggestions.map((suggestion) => suggestion.familyId));
    const matcher = new FoodMatchingService(catalogue);
    return {
      locked,
      count: list.entries.length,
      tiles: Object.fromEntries(suggestions.map((suggestion) => [suggestion.suggestionId, this.#tile(suggestion, store, places)])),
      chips: locked ? [] : list.entries
        .filter((entry) => entry.entrySource === 'manual' || !shown.has(entry.item?.familyId))
        .map((entry) => ({ entryId: entry.entryId, icon: iconOf(entry, catalogue), label: entry.displayName })),
      showCards: profile?.foodCardsEnabled ?? true,
      showMacros: profile?.macroTrackingEnabled ?? true,
      search: (text) => matcher.findIngredientCandidates(text).map((item) => {
        const family = catalogue.findFamily(item.familyId);
        return { itemId: item.itemId, icon: family.iconName, label: foodName(item, family) };
      }),
      actions: {
        addFood: (itemId) => this.addManualEntry(new ShoppingListEntry({ itemId, entrySource: 'manual' })),
        addTyped: (displayName) => this.addManualEntry(new ShoppingListEntry({ displayName, entrySource: 'manual' })),
        takeOff: (entryId) => this.#takeOff(list.entries.find((entry) => entry.entryId === entryId)),
      },
    };
  }

  /** One of Shopping Day's tiles, for inventory's FoodTile. Its name says when it is on the list */
  #tile({ suggestionId, familyId, reason, accepted }, store, places) {
    const family = store.catalogue.findFamily(familyId);
    const batches = store.getBatchesByFamily(familyId);
    const card = batches.length ? foodCardData({ family, batches, catalogue: store.catalogue, nutrition: this.#nutrition })
      : { icon: family.iconName, title: family.familyName, type: family.foodType, qty: 'Run out', extras: [] };
    return {
      id: suggestionId, familyId, icon: family.iconName, label: family.familyName + (accepted ? ', on the list' : ''),
      goingOff: reason === 'going-off', card, where: batches.length ? placeText(card.locationId, places) : '',
    };
  }

  /** One row of My List. The ~kcal tag reads as a receipt's does: one portion, always "~" until the user sets their own (Phase 6) */
  #row(entry, catalogue, macroOn) {
    const { item, displayName: label } = entry;
    const row = { icon: iconOf(entry, catalogue), label, packs: entry.packCount, bought: entry.inBasket, tag: null, tagLabel: '' };
    if (!macroOn || !item) return row;
    const estimate = this.#nutrition.forFood(item, item.toGrams(item.measure === 'unit' ? 1 : 100));
    if (!estimate.isComplete()) return row;
    const kcal = Math.round(estimate.getKnownValues().energyKcal);
    return { ...row, tag: `~${kcal} kcal`, tagLabel: `Macros for ${label}: ${kcal} kcal a portion, assumed from the food database. Edit or scan the label` };
  }

  /** The pack stepper: 1 to 99. The entry on the screen changes first, so quick taps add up */
  async #step(entryId, direction) {
    const entry = this.#list.entries.find((other) => other.entryId === entryId);
    if (!entry) return;
    entry.updatePackCount(Math.max(1, Math.min(MAX_PACKS, entry.packCount + direction)));
    await this.editEntry(entry);
  }

  async #takeOff(entry) {
    if (entry) await this.editEntry(new ShoppingListEntry({ ...entry.toJSON(), packCount: 0 }));
  }

  /** My List's bin: every entry comes off, which ends the list */
  async #deleteList() {
    for (const entry of [...this.#list.entries]) await this.#takeOff(entry);
  }
}

/** The packs on a list, one number per entry: the same before and after means nothing was added */
const packsOn = (list) => list.entries.map((entry) => entry.packCount).join();

/** A food's picture, or the list's for typed food */
const iconOf = (entry, catalogue) => (entry.item ? catalogue.findFamily(entry.item.familyId).iconName : 'list');
