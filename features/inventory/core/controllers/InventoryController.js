/* InventoryController «C» · diagram V4 · feature: inventory · status: built */
import { Controller } from '../../../../core/base/Controller.js';
import { emit } from '../../../../core/event-bus.js';
import { today } from '../../../../core/util/dates.js';
import { newId } from '../../../../core/util/ids.js';
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { repository } from '../../../../core/data/LocalRepository.js';
import { NutritionService, portionOf } from '../../../macros/index.js';
import { CookwareItem } from '../../kinds/cookware/models/CookwareItem.js';
import { FoodBatch } from '../../kinds/food/models/FoodBatch.js';
import { ExpiryEstimationService } from '../../kinds/food/services/ExpiryEstimationService.js';
import { changeWords } from '../../kinds/food/services/food-changes.js';
import { foodForm } from '../../kinds/food/services/food-form.js';
import { MEAL_PREP } from '../../kinds/food/services/food-text.js';
import { poolFor } from '../../kinds/food/services/recipe-pool.js';
import { tilesOf } from '../../kinds/food/services/food-tiles.js';
import { foodCardData } from '../../kinds/food/services/food-card-data.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';
/** The history shows this many changes, newest first */
const HISTORY_LENGTH = 20;
/** The longest name for your own cookware */
const MAX_COOKWARE_NAME = 30;
/** Cooking stops looking for more of a food when no more than this is missing (the prototype's takeG) */
const CLOSE_ENOUGH_G = 0.5;

/** Changes that load, alter and save the kitchen run one after another, so two quick taps can't overwrite each other */
let lastChange = Promise.resolve();
function inTurn(change) {
  const mine = lastChange.then(change);
  lastChange = mine.catch(() => {});
  return mine;
}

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
 * One controller class for every inventory screen; each open screen has its own instance. The route's params say what it shows:
 *   { place: 'kitchen' | 'fridge' | 'cupboard' }                       KitchenView
 *   { mode: 'add', place: 'fridge' | 'cupboard' } or { mode: 'edit', batchId }   FoodFormView
 *   {}                                                                 CookwareView
 * Every saved change emits 'inventory:changed' { reason }, and open screens load again when they hear it. The other events
 * are in the inventory README.
 *
 * new InventoryController()                                       the app's repository and services
 * new InventoryController({ repository, nutrition, expiry, units })   others (tests)
 */
export class InventoryController extends Controller {
  #repository;
  #nutrition;
  #expiry;
  #units;
  #place = 'kitchen';

  constructor({ repository: repo = repository, nutrition = new NutritionService(), expiry = new ExpiryEstimationService(), units = new UnitConversionService() } = {}) {
    super();
    this.#repository = repo;
    this.#nutrition = nutrition;
    this.#expiry = expiry;
    this.#units = units;
  }

  /** The screen opens: show this route's place, or the form when the params have a mode */
  async enter({ place = 'kitchen', mode = null, batchId = null } = {}) {
    this.#place = place;
    if (mode) await this.#openForm(mode, place, batchId);
    else await this.loadInventory();
  }

  /** Back on top (the fridge or cupboard closed): show the kitchen as it is now */
  async resume() {
    await this.loadInventory();
  }

  /** +loadInventory() InventoryStore · loads the kitchen and, when a screen is attached, shows its food and history, or its cookware */
  async loadInventory() {
    const [store, locations, profile] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
    if (!store) return store;
    this.view?.showKitchen?.(store.getActiveBatches(), this.#sceneOf(store, locations, profile));
    this.view?.showHistory?.(recent(store));
    this.view?.showCookware?.(store.cookware);
    return store;
  }

  /**
   * +addItem(String itemId, float amount, Date bestBefore, String locationId, bool opened) bool
   * False, with the problems shown, if something is missing. bestBefore is saved as given: the form already shortened it for opened food.
   */
  addItem(itemId, amount, bestBefore, locationId, opened) {
    return inTurn(async () => {
      const [store, locations] = await Promise.all([this.#repository.loadInventory(), this.#repository.loadStorageLocations()]);
      const item = store.catalogue.findItem(itemId);
      const problems = this.#problems(item, { amount, bestBeforeDate: bestBefore, locationId }, locations);
      if (problems.length) {
        this.view?.showValidationErrors?.(problems);
        return false;
      }
      const batch = new FoodBatch({
        batchId: newId('batch'), itemId, locationId, inventoryId: store.inventoryId, amount,
        purchaseDate: today(), bestBeforeDate: bestBefore, entrySource: 'manual',
      });
      if (opened) batch.markOpened(today());
      store.addBatch(batch);
      await this.#save(store, batch, 'add', amount, { itemId });
      emit('inventory:changed', { reason: 'add' });
      return true;
    });
  }

  /**
   * +editBatch(FoodBatch batch) bool · saves a changed batch. With nothing left (amount 0) it was used up, and undo brings it back
   * Moving food to another place comes here too. A batch that only moved is not logged: the prototype's history leaves moves out.
   */
  editBatch(batch) {
    if (batch.amount === 0) return this.markUsedUp(batch.batchId);
    return inTurn(async () => {
      const [store, locations] = await Promise.all([this.#repository.loadInventory(), this.#repository.loadStorageLocations()]);
      const saved = store.batches.find((b) => b.batchId === batch.batchId);
      const problems = saved ? this.#problems(store.catalogue.findItem(saved.itemId), batch, locations) : ['That food has gone'];
      if (problems.length) {
        this.view?.showValidationErrors?.(problems);
        return false;
      }
      const before = snapshot(saved);
      const onlyMoved = ['amount', 'bestBeforeDate', 'opened'].every((field) => saved[field] === batch[field]);
      if (onlyMoved && saved.locationId === batch.locationId) return true;
      store.addBatch(new FoodBatch({ ...saved.toJSON(), ...snapshot(batch), itemId: saved.itemId }));
      if (onlyMoved) await this.#repository.saveInventory(store);
      else await this.#save(store, saved, 'edit', batch.amount - saved.amount, before);
      emit('inventory:changed', { reason: onlyMoved ? 'move' : 'edit' });
      return true;
    });
  }

  /** +removeBatch(String batchId) bool · bins the whole batch. It stays at amount 0, so undo can bring it back */
  removeBatch(batchId) {
    return this.#useUp(batchId, 'bin', (batch) => batch.amount);
  }

  /** +markUsedUp(String batchId) bool · the whole batch was used (Use soon, Phase 4) */
  markUsedUp(batchId) {
    return this.#useUp(batchId, 'used', (batch) => batch.amount);
  }

  /** +eatPortion(String batchId) bool · eats one portion of it (1 unit, or 100 g or ml, unless changed in Food macros), or what is left. Units go in halves (the prototype's takeG) */
  eatPortion(batchId) {
    return this.#useUp(batchId, 'plate', (batch, item) => {
      const portion = Math.min(portionOf(item), batch.amount);
      return item.measure === 'unit' ? Math.ceil(portion * 2 - 1e-9) / 2 : portion;
    });
  }

  /**
   * +consumeForRecipe(CookingSession session) bool · takes what was cooked out of the kitchen; false when none of it was there
   * Each ingredient's amount for that many people, as the recipe page showed it, comes from the batches that page counted (poolFor),
   * soonest to expire first. What isn't there is skipped. One change and one save, with a 'used' transaction for each batch, so each can
   * be undone. Nothing is logged as eaten: the meal is, once, on Meal done.
   */
  consumeForRecipe(session) {
    return inTurn(async () => {
      const store = await this.#repository.loadInventory();
      if (!store) return false;
      const befores = new Map();
      for (const ingredient of session.getUsedIngredients()) {
        let left = ingredient.getScaledGrams(session.recipe.baseServings, session.servings) ?? 0;
        for (const batch of poolFor(store, ingredient)) {
          if (left <= CLOSE_ENOUGH_G) break;
          const item = store.catalogue.findItem(batch.itemId);
          const before = snapshot(batch);
          if (!batch.consume(amountFor(item, left))) continue;
          left -= item.toGrams(before.amount - batch.amount);
          if (!befores.has(batch)) befores.set(batch, before); // two ingredients from one batch are one change
        }
      }
      if (!befores.size) return false;
      const logged = [...befores].map(([batch, before]) => [batch, transactionOf(store, batch, 'used', before.amount - batch.amount, before)]);
      await this.#saveWith(store, ...logged.map(([, transaction]) => transaction));
      const lastOf = new Map(logged.map(([batch, { transactionId }]) => [store.catalogue.findItem(batch.itemId).familyId, transactionId]));
      for (const [familyId, transactionId] of lastOf) tellIfRanOut(store, familyId, transactionId);
      emit('inventory:changed', { reason: 'cooked' });
      return true;
    });
  }

  /** +undo(String transactionId) bool · takes back that one change to its batch, and keeps the ones made after it; takes out one that was added. False if it was already undone */
  undo(transactionId) {
    return inTurn(async () => {
      const store = await this.#repository.loadInventory();
      const transaction = store?.transactions.find((t) => t.transactionId === transactionId);
      if (!transaction?.reverse()) return false;
      const { transactionType } = transaction;
      const changed = takeBack(store, transaction);
      await this.#saveWith(store, transaction, ...changed);
      emit('inventory:undone', { transactionId, transactionType });
      emit('inventory:changed', { reason: 'undo' });
      return true;
    });
  }

  /** +setCookwareOwned(String cookwareId, bool owned) void · also how your own cookware is removed: it stays, not owned and not shown */
  setCookwareOwned(cookwareId, owned) {
    return inTurn(async () => {
      const store = await this.#repository.loadInventory();
      const item = store?.cookware.find((c) => c.cookwareId === cookwareId);
      if (!item) return;
      item.setOwned(owned);
      await this.#repository.saveInventory(store);
      emit('inventory:changed', { reason: 'cookware' });
    });
  }

  /**
   * +addCustomCookware(String name) CookwareItem · null for an empty name
   * A name you already have, ours or your own, is ticked instead of added twice.
   */
  addCustomCookware(name) {
    return inTurn(async () => {
      const cookwareName = String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_COOKWARE_NAME).trim();
      if (!cookwareName) return null;
      const store = await this.#repository.loadInventory();
      let item = store.cookware.find((c) => c.cookwareName.toLowerCase() === cookwareName.toLowerCase());
      if (item?.owned) return item;
      if (item) item.setOwned(true);
      else {
        item = new CookwareItem({ cookwareId: newId('cw'), cookwareName, owned: true, custom: true });
        store.cookware.push(item);
        store.cookwareIds.push(item.cookwareId);
      }
      await this.#repository.saveInventory(store);
      emit('inventory:changed', { reason: 'cookware' });
      return item;
    });
  }

  /**
   * What KitchenView draws, worked out here so the view calls no models or services:
   *   place       'kitchen', 'fridge' or 'cupboard'
   *   places      { locationId: name }, with any renamed shelves
   *   tiles       one per family per place: { id, familyId, locationId, icon, label, count, batchIds, goingOff, card }; its most urgent batch is first
   *   families    the FoodFamily of everything in stock
   *   changes     { transactionId: words } for the history and the message after a change (food-changes.js)
   *   showCards, showMacros, showUndo   the user's preferences
   *   renamePlace(locationId, name)     gives a shelf a new name and saves it (a change for the team to agree: V4 has no operation for it)
   */
  #sceneOf(store, locations, profile) {
    const { catalogue } = store;
    const showMacros = profile?.macroTrackingEnabled ?? true;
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
          batchIds: tile.batches.map((batch) => batch.batchId),
          goingOff: tile.goingOff,
          card: foodCardData({ family, batches: tile.batches, catalogue, nutrition: this.#nutrition }),
        };
      }),
      families: [...new Set(tiles.map((tile) => tile.familyId))].map((id) => catalogue.findFamily(id)),
      showCards: profile?.foodCardsEnabled ?? true,
      showMacros,
      showUndo: profile?.undoPromptEnabled ?? true,
      changes: Object.fromEntries(recent(store).map((transaction) => [transaction.transactionId, changeWords(transaction, { store, nutrition: showMacros ? this.#nutrition : null })])),
      renamePlace: (locationId, name) => this.#renamePlace(locationId, name),
    };
  }

  /** Add or edit food opens. form is the second argument FoodFormView's show methods take, like KitchenView's scene (not on V4) */
  async #openForm(mode, side, batchId) {
    const [store, locations, profile] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
    const batch = mode === 'edit' ? store?.batches.find((b) => b.batchId === batchId) : null;
    // The same food in the same place, bought another time: each pack has its own amount and date, so the form can go to any of them
    const packs = batch ? tilesOf(store.getActiveBatches(), store.catalogue).find((tile) => tile.batches.some((other) => other.batchId === batchId))?.batches ?? [] : [];
    const form = foodForm({
      packs, openPack: (otherId) => this.#openForm(mode, side, otherId),
      batch, side, locations, catalogue: store.catalogue, expiry: this.#expiry,
      closedDate: batch && dateBeforeOpening(store, batch), showMacros: profile?.macroTrackingEnabled ?? true,
    });
    if (batch) this.view?.showEditForm(batch, form);
    else this.view?.showAddItemForm(form);
  }

  /** Use up some or all of one batch and log it, so it can be undone. amountOf(batch, item) says how much goes */
  #useUp(batchId, transactionType, amountOf) {
    return inTurn(async () => {
      const store = await this.#repository.loadInventory();
      const batch = store?.batches.find((b) => b.batchId === batchId);
      const item = batch && store.catalogue.findItem(batch.itemId);
      if (!item || batch.isUsedUp()) return false;
      const before = snapshot(batch);
      batch.consume(amountOf(batch, item));
      const amount = before.amount - batch.amount;
      const transaction = await this.#save(store, batch, transactionType, amount, before);
      const { transactionId } = transaction;
      if (transactionType === 'plate') emit('inventory:food-eaten', { itemId: item.itemId, grams: item.toGrams(amount), transactionId });
      tellIfRanOut(store, item.familyId, transactionId);
      emit('inventory:changed', { reason: transactionType });
      return true;
    });
  }

  /** Save the kitchen, and the change to one batch in its history */
  async #save(store, batch, transactionType, amount, before) {
    const transaction = transactionOf(store, batch, transactionType, amount, before);
    await this.#saveWith(store, transaction);
    return transaction;
  }

  /** Asked for together, so the food and its history are both saved or neither is, and trying again is safe */
  async #saveWith(store, ...transactions) {
    await Promise.all([this.#repository.saveInventory(store), ...transactions.map((transaction) => this.#repository.saveTransaction(transaction))]);
  }

  /** What is wrong with an amount, a date and a place, in words for the form */
  #problems(item, { amount, bestBeforeDate, locationId }, locations) {
    const problems = [];
    if (!item) return ['Pick a food first'];
    if (!this.#units.canConvertToGrams(item.measure, item) || !(this.#units.convert(amount, item.measure, 'g', item) > 0)) problems.push('Say how much there is');
    if (!bestBeforeDate) problems.push('Say when to use it by');
    if (!locations.some((location) => location.locationId === locationId)) problems.push('Pick where it goes');
    return problems;
  }

  #renamePlace(locationId, name) {
    return inTurn(async () => {
      const location = (await this.#repository.loadStorageLocations()).find((place) => place.locationId === locationId);
      const old = location?.locationName;
      location?.rename(name);
      if (!location || location.locationName === old) return false;
      await this.#repository.saveStorageLocation(location);
      emit('inventory:changed', { reason: 'rename' });
      return true;
    });
  }
}

/** A change to one batch, for the history */
function transactionOf(store, batch, transactionType, amount, before) {
  return new InventoryTransaction({
    transactionId: newId('txn'), transactionType, amount, before, occurredAt: new Date().toISOString(),
    reversed: false, inventoryId: store.inventoryId, batchId: batch.batchId,
  });
}

/**
 * Takes one change back out of its batch, in the store, also when the batch changed again since. Eaten, binned or used food goes back in; an
 * edit's amount is taken off again, and what it had set (date, opened, place) goes back unless a later edit set it: then that edit's "before"
 * changes instead. Returns the later transactions it changed. Food whose adding was undone too stays gone.
 */
function takeBack(store, { batchId, before, transactionType, amount, transactionId }) {
  if (transactionType === 'add') {
    store.removeBatch(batchId);
    return [];
  }
  const mine = store.transactions.filter((other) => other.batchId === batchId);
  const now = store.batches.find((batch) => batch.batchId === batchId);
  if (!now) {
    if (!mine.some((other) => other.transactionType === 'add' && other.reversed)) store.addBatch(new FoodBatch({ batchId, inventoryId: store.inventoryId, ...before }));
    return [];
  }
  const batch = new FoodBatch({ ...now.toJSON(), itemId: before.itemId });
  batch.updateAmount(Math.max(0, now.amount + (transactionType === 'edit' ? -amount : amount)));
  const changed = new Set();
  if (transactionType === 'edit') {
    const later = mine.slice(0, mine.findIndex((other) => other.transactionId === transactionId)).reverse() // the history has the newest first; these came after this edit, oldest first
      .filter((other) => other.transactionType === 'edit' && !other.reversed);
    for (const field of ['bestBeforeDate', 'opened', 'locationId']) {
      const states = [...later.map((other) => other.before[field]), now[field]]; // what it was after this edit, and after each later one
      const mineLasted = states.findIndex((state) => state !== states[0]); // the first state that a later edit set
      const until = mineLasted < 0 ? states.length : mineLasted;
      if (before[field] === states[0]) continue;
      for (const other of later.slice(0, until)) {
        other.before = { ...other.before, [field]: before[field] };
        changed.add(other);
      }
      if (until === states.length) batch[field] = before[field];
    }
  }
  store.addBatch(batch);
  return [...changed];
}

/** Grams in the item's own measure, units up to the next half (the prototype's takeG) */
function amountFor(item, grams) {
  const amount = item.fromGrams(grams);
  return item.measure === 'unit' ? Math.ceil(amount * 2 - 1e-9) / 2 : amount;
}

/** 'inventory:ran-out' when a change took the last of a family. Meal prep is never bought, so it says nothing */
function tellIfRanOut(store, familyId, transactionId) {
  if (store.catalogue.findFamily(familyId).foodType !== MEAL_PREP && !store.getBatchesByFamily(familyId).length) emit('inventory:ran-out', { familyId, transactionId });
}

/** The changes the history shows */
const recent = (store) => store.transactions.slice(0, HISTORY_LENGTH);

/** A batch as it is now, for a transaction's before */
function snapshot({ itemId, amount, bestBeforeDate, opened, locationId }) {
  return { itemId, amount, bestBeforeDate, opened, locationId };
}

/** The date an opened batch had before it was opened, from the change that opened it; null if the history doesn't say */
function dateBeforeOpening(store, batch) {
  if (!batch.opened) return null;
  const opening = store.transactions.find((t) => t.batchId === batch.batchId && t.transactionType === 'edit' && !t.reversed && !t.before.opened);
  return opening?.before.bestBeforeDate ?? null;
}
