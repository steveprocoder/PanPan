/* ExpiryController «C» · diagram V2 · feature: expiry · status: built */
import { Controller } from '../../../core/base/Controller.js';
import { repository } from '../../../core/data/LocalRepository.js';
import { router } from '../../../core/router.js';
import { today as todayISO } from '../../../core/util/dates.js';
import { newId } from '../../../core/util/ids.js';
import { NotificationService } from '../../../shared/notifications/services/NotificationService.js';
import { InventoryController, OFF_DAYS, amtText, cookPicks, foodCardData, foodName, placeText, useByText } from '../../inventory/index.js';
import { NutritionService } from '../../macros/index.js';
import { ShoppingListController, ShoppingListEntry, listUndo } from '../../shopping/index.js';
import { ExpiryAlert } from '../models/ExpiryAlert.js';
import { alertWords } from '../services/alert-text.js';
import { expirySession } from '../services/expiry-session.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';
/** Food with up to this many days left is "soon": amber (the food card's rule) */
const SOON_DAYS = 5;
/** Tubs made by cooking are never bought */
const MEAL_PREP = 'Meal prep';

/**
 * Note on diagram: The default alert period is 3 days and can be changed.
 * Links on the diagram:
 *   - - > InventoryStore (dependency) checks dates
 *   - - > ExpiryAlert (dependency) creates
 *   - - > NotificationService (dependency) sends alerts
 *   - - > InventoryController (dependency) applies actions
 *   - - > ShoppingListController (dependency) replenishes discarded food
 *   - - > RecipeController (dependency) prioritises expiring food · Phase 5; until then findRecipe picks the food to cook
 *
 * The controller of Use soon (route expiring). Home has its own one, for checkInventory. Both share the food kept and the alerts
 * made this session (services/expiry-session.js).
 *
 * The second argument of the view's showAffectedItems, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is):
 *   heading       the alert period: '3 days'
 *   rows          { batchId: { label, when, urgency ('is-urgent', 'is-soon' or ''), where, tile } }; tile is for inventory's FoodTile, with its food card
 *   showCards, showMacros   the user's preferences
 *   message       the last thing done: { id, icon, text, sub }, or null
 *   undo()        puts the food of that message back (and takes it off the shopping list, if binning put it there)
 *
 * new ExpiryController()                              the app's repository and notification engine
 * new ExpiryController({ repository, engine, ... })   others (tests)
 */
export class ExpiryController extends Controller {
  #repository;
  #engine;
  #inventory;
  #shopping;
  #nutrition;
  #message = null;

  constructor({ repository: repo = repository, engine, inventory, shopping, nutrition = new NutritionService() } = {}) {
    super();
    this.#repository = repo;
    this.#engine = engine;
    this.#inventory = inventory ?? new InventoryController({ repository: repo });
    this.#shopping = shopping ?? new ShoppingListController({ repository: repo });
    this.#nutrition = nutrition;
  }

  /** Use soon opens */
  async enter() {
    await this.#show();
  }

  /** Back on top (recipes closed): show the food as it is now */
  async resume() {
    this.#message = null;
    await this.#show();
  }

  /**
   * +checkInventory(Date today) List<ExpiryAlert>
   * The alert about the food to use soon, or [] when there is none. A new alert is made, and sent, only when some of that food is new to
   * this session's alerts: once at the start, and again when more food starts going off. Binning, using or keeping food sends nothing.
   */
  checkInventory(today = todayISO()) {
    return expirySession.inTurn(async () => {
      const { batches, store, profile } = await this.#toUseSoon();
      if (!batches.length) return [];
      const { alerts } = expirySession;
      const known = new Set(alerts.flatMap((alert) => alert.batchIds));
      let alert = alerts.at(-1);
      if (batches.every((batch) => known.has(batch.batchId))) {
        // Food that came back (undo) after a newer alert belongs to the latest one too
        alert.batchIds = [...new Set([...alert.batchIds, ...batches.map((batch) => batch.batchId)])];
        alert.batches = batches;
        return [alert];
      }
      alert = new ExpiryAlert({ alertId: newId('alert'), generatedAt: new Date().toISOString(), userId: USER_ID, batchIds: batches.map((batch) => batch.batchId) });
      alert.batches = batches;
      alert.words = alertWords(batches, store.catalogue, today);
      alerts.push(alert);
      const notifications = new NotificationService({ profile, engine: this.#engine });
      await notifications.sendPhoneAlert(alert);
      await notifications.sendSmartwatchAlert(alert);
      return [alert];
    });
  }

  /** +openAlert(String alertId) List<FoodBatch> · marks the alert opened and gives its food that is still to use soon; [] for an unknown alert */
  async openAlert(alertId) {
    const alert = expirySession.alerts.find((other) => other.alertId === alertId);
    if (!alert) return [];
    alert.markOpened();
    const { batches } = await this.#toUseSoon();
    return batches.filter((batch) => alert.batchIds.includes(batch.batchId));
  }

  /** +keepItem(String batchId) void · leave it out of Use soon for the rest of the session */
  async keepItem(batchId) {
    expirySession.kept.add(batchId);
    await this.#show();
  }

  /** +markUsed(String batchId) void · all of it was used */
  async markUsed(batchId) {
    const food = await this.#food(batchId);
    if (food && await this.#inventory.markUsedUp(batchId)) {
      await this.#say({ ...food, text: 'Used up ' + food.name, sub: food.amount });
    }
    await this.#show();
  }

  /**
   * +discardAndReplenish(String batchId) void
   * Bins it and puts the food on the shopping list. Undo does both the other way round. Meal prep is only binned: nobody sells it.
   */
  async discardAndReplenish(batchId) {
    const food = await this.#food(batchId);
    if (food) {
      const listed = (await this.#shopping.loadList()).entries.some((entry) => entry.item?.familyId === food.family.familyId);
      if (await this.#inventory.removeBatch(batchId)) {
        const text = 'Binned ' + food.name;
        if (food.family.foodType === MEAL_PREP) await this.#say({ ...food, text, sub: food.amount });
        else {
          await this.#replenish(food.family, await this.#lastChange(batchId));
          await this.#say({ ...food, text, sub: listed ? 'Already on your shopping list' : 'Added to your shopping list' });
        }
      }
    }
    await this.#show();
  }

  /** +findRecipe(List<String> batchIds) void · picks that food to cook and opens What Do I Cook? (Phase 5) */
  async findRecipe(batchIds) {
    for (const batchId of batchIds) {
      const food = await this.#food(batchId);
      if (food && !cookPicks.has(food.family.familyId)) cookPicks.toggle(food.family.familyId);
    }
    if (router.has('cook')) await router.go('cook');
    else console.info('Not built yet: cook');
  }

  /** The active food within the alert period that the user didn't keep, soonest first (the prototype's expiring()). Food with no date never is */
  async #toUseSoon() {
    const [store, profile] = await Promise.all([this.#repository.loadInventory(), this.#repository.loadUserProfile(USER_ID)]);
    const batches = store.getExpiring(profile.expiryAlertDays).filter((batch) => !expirySession.kept.has(batch.batchId));
    return { batches, store, profile };
  }

  /** Show Use soon as it is now. The food on it has been seen, so its alert is opened */
  async #show() {
    if (!this.view) return;
    const [alert] = await this.checkInventory(todayISO());
    const batches = alert ? await this.openAlert(alert.alertId) : [];
    const [{ store, profile }, locations] = await Promise.all([this.#toUseSoon(), this.#repository.loadStorageLocations()]);
    const places = Object.fromEntries(locations.map((location) => [location.locationId, location.locationName]));
    const days = profile.expiryAlertDays;
    this.view.showAffectedItems?.(batches, {
      heading: days === 1 ? '1 day' : `${days} days`,
      rows: Object.fromEntries(batches.map((batch) => [batch.batchId, this.#row(batch, store.catalogue, places)])),
      showCards: profile.foodCardsEnabled,
      showMacros: profile.macroTrackingEnabled,
      message: this.#message,
      undo: () => this.#undo(),
    });
    for (const batch of batches) this.view.showItemActions?.(batch);
    this.view.showFindRecipeAction?.();
  }

  #row(batch, catalogue, places) {
    const { family, label, amount } = describe(batch, catalogue);
    const days = batch.daysUntilExpiry();
    const place = placeText(batch.locationId, places);
    return {
      label,
      when: useByText(days),
      urgency: days <= OFF_DAYS ? 'is-urgent' : days <= SOON_DAYS ? 'is-soon' : '',
      where: `${place} · ${amount}`,
      tile: {
        id: batch.batchId, familyId: family.familyId, icon: family.iconName, label, goingOff: days <= OFF_DAYS, where: place,
        card: foodCardData({ family, batches: [batch], catalogue, nutrition: this.#nutrition }),
      },
    };
  }

  /** What a message needs to know about a batch, before it goes: its family, its name in a sentence and its amount. Null if it has gone */
  async #food(batchId) {
    const store = await this.#repository.loadInventory();
    const batch = store.getActiveBatches().find((other) => other.batchId === batchId);
    if (!batch) return null;
    const { family, label, amount } = describe(batch, store.catalogue);
    return { batchId, family, name: label.toLowerCase(), amount };
  }

  /** Put the family on the shopping list, and remember that this change did, so undoing it takes it off. If it was the last of it, the list has it already (shopping's listener) */
  async #replenish(family, transactionId) {
    const entry = new ShoppingListEntry({ entryId: newId('entry'), itemId: family.getItems()[0].itemId, entrySource: 'binned' });
    await this.#shopping.addManualEntry(entry);
    const { entries } = await this.#shopping.loadList();
    if (entries.some((other) => other.entryId === entry.entryId)) listUndo.remember(transactionId, entry.entryId);
  }

  async #say({ batchId, family, text, sub }) {
    this.#message = { id: await this.#lastChange(batchId), icon: family.iconName, text, sub };
  }

  /** The id of the newest change to a batch (its events don't carry it, and the actions only say whether they worked) */
  async #lastChange(batchId) {
    return (await this.#repository.loadInventory()).transactions.find((transaction) => transaction.batchId === batchId)?.transactionId;
  }

  async #undo() {
    const { id } = this.#message ?? {};
    this.#message = null;
    if (id) await this.#inventory.undo(id);
    await this.#show();
  }
}

/** A batch's family, its food's full name and how much there is */
function describe(batch, catalogue) {
  const item = catalogue.findItem(batch.itemId);
  const family = catalogue.findFamily(item.familyId);
  return { family, label: foodName(item, family), amount: amtText(item.measure, batch.amount, family.foodType === MEAL_PREP) };
}
