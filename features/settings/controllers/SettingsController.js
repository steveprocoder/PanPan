/* SettingsController «C» · diagram V3 · feature: settings · status: stub */
import { Controller } from '../../../core/base/Controller.js';
import { DATA_SOURCE, EXPLORING, setExploring } from '../../../core/data/config.js';
import { repository } from '../../../core/data/LocalRepository.js';
import { emit } from '../../../core/event-bus.js';
import { makeNotifier } from '../../../shared/notifications/services/notifier-config.js';
import { account as appAccount } from '../../../shared/user/services/account.js';
import { foodName, useByText } from '../../inventory/index.js';

/** Every account's own profile has this id: the database keeps each account's records apart (shared/user/README.md) */
const USER_ID = 'user-1';
/** Recipe requests: how many, and how long each may be. The backend cuts to the same (backend/recipe_idea.py) */
const MOST_REQUESTS = 10;
const LONGEST_REQUEST = 80;

/** Changes load, alter and save the profile one after another, so two quick taps can't overwrite each other */
let lastChange = Promise.resolve();
function inTurn(change) {
  const mine = lastChange.then(change);
  lastChange = mine.catch(() => {});
  return mine;
}

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> UserProfile (association) manages
 *   - - > LocalRepository (dependency) loads and saves
 *   - - > HeadsetSyncService (dependency) pairs headset
 *
 * Every change is saved at once and emits 'settings:changed' { key }, the profile's field. core/app.js sets the motion from it, and the
 * screens below Settings show it when they are back on top (resume).
 * Built: everything but pairHeadset, so the status stays stub until Phase 7.
 *
 * The second argument of the view's showSettings and the third of showPairingStatus are not on V4 (a change for the team to agree):
 *   showSettings(profile, { mock, account, logIn, requests, learned })  mock: the notification engine is the mock (the Mock badge)
 *                                                 account: { email, logOut }, who is logged in; null in the demo, which has no accounts
 *                                                 logIn: leaves the demo for the login screen; null unless exploring without an account
 *                                                 requests: { most, longest, add(text), remove(text) }, the recipe requests in the profile's recipeRequests
 *                                                 learned: { forget() }, empties the recipes turned down, the profile's recipeTurnedDown
 *   showPairingStatus('watch', paired, face)      face: { icon, name, when }, what the paired watch shows
 *
 * new SettingsController()                          the app's repository and notification engine
 * new SettingsController({ repository, engine, account, logIn })    others (tests)
 */
export class SettingsController extends Controller {
  #repository;
  #engine;
  #account;
  #daysTurn = 0; // the latest tap on the alert days
  #logIn;

  constructor({ repository: repo = repository, engine = makeNotifier(), account = DATA_SOURCE === 'database' ? appAccount : null, logIn = EXPLORING ? () => setExploring(false) : null } = {}) {
    super();
    this.#repository = repo;
    this.#engine = engine;
    this.#account = account;
    this.#logIn = logIn;
  }

  async enter() {
    await this.loadProfile();
  }

  async resume() {
    await this.loadProfile();
  }

  /** +loadProfile() UserProfile · the user's settings, shown when a screen is attached */
  async loadProfile() {
    const profile = await this.#repository.loadUserProfile(USER_ID);
    this.view?.showSettings?.(profile, {
      mock: this.#engine.name === 'mock',
      account: this.#account && { email: this.#account.email, logOut: () => this.#account.logOut() },
      logIn: this.#logIn,
      requests: { most: MOST_REQUESTS, longest: LONGEST_REQUEST, add: (text) => this.#addRequest(text), remove: (text) => this.#removeRequest(text) },
      learned: { forget: () => this.#forget() },
    });
    this.view?.showAlertDaysPicker?.(profile.expiryAlertDays);
    await this.#showWatch(profile);
    return profile;
  }

  /** +setExpiryAlertDays(int days) void · 1 to 7 (anything else throws). Food newly within the period gets its alert when Home is back on top */
  async setExpiryAlertDays(days) {
    this.#daysTurn += 1;
    const turn = this.#daysTurn;
    let profile = null;
    try {
      profile = await this.#change('expiryAlertDays', (p) => p.setExpiryAlertDays(days));
    } finally { // not saved: the days as they still are. A newer tap shows its own
      profile ??= await this.#repository.loadUserProfile(USER_ID);
      if (turn === this.#daysTurn) this.view?.showAlertDaysPicker?.(profile.expiryAlertDays);
    }
    await this.#showWatch(profile);
  }

  /** +setNotifications(bool enabled) void */
  async setNotifications(enabled) {
    await this.#change('notificationsEnabled', (profile) => profile.enableNotifications(enabled));
    await this.loadProfile();
  }

  /** +updatePreference(String key, bool value) void · reducedMotion, foodCardsEnabled, undoPromptEnabled or macroTrackingEnabled */
  async updatePreference(key, value) {
    await this.#change(key, (profile) => profile.updatePreference(key, value));
    await this.loadProfile();
  }

  /** +pairSmartwatch(String deviceId) bool · pairs a watch through the notification engine, or unpairs it with null. True when one is paired now */
  async pairSmartwatch(deviceId) {
    const found = deviceId ? await this.#engine.pair('watch', deviceId) : false;
    let profile;
    if (found || !deviceId) profile = await this.#change('smartwatchPaired', (p) => p.pairSmartwatch(deviceId));
    else profile = await this.#repository.loadUserProfile(USER_ID); // it wasn't found: as it was
    await this.#showWatch(profile);
    return profile.smartwatchPaired;
  }

  /** +pairHeadset(String deviceId) bool */
  async pairHeadset(deviceId) {
    throw new Error('Not built yet: SettingsController.pairHeadset');
  }

  /**
   * +resetData() void · Reset demo: every collection goes back to its seed file. With an account it is Start again: everything in the account goes for good. Emits 'settings:reset'; the view then opens the app again, so what is only
   * kept for the session starts again too. It calls the data source itself, as core/app.js does at the start: V4's LocalRepository has no method for it.
   */
  async resetData() {
    const { source } = this.#repository;
    await inTurn(() => (source.clear ? source.clear() : source.loadSeeds?.()));
    emit('settings:reset', {});
  }

  /** A recipe request, on one line. An empty one, one that is there already and one too many are left out. updatePreference takes only a bool on V4 */
  async #addRequest(text) {
    const request = String(text).replace(/\s+/g, ' ').trim().slice(0, LONGEST_REQUEST).trim();
    const isThere = (profile) => profile.recipeRequests.some((other) => other.toLowerCase() === request.toLowerCase());
    if (request) {
      await this.#change('recipeRequests', (profile) => {
        if (profile.recipeRequests.length < MOST_REQUESTS && !isThere(profile)) profile.recipeRequests.push(request);
      });
    }
    await this.loadProfile();
  }

  async #removeRequest(text) {
    await this.#change('recipeRequests', (profile) => { profile.recipeRequests = profile.recipeRequests.filter((other) => other !== text); });
    await this.loadProfile();
  }

  async #forget() {
    await this.#change('recipeTurnedDown', (profile) => { profile.recipeTurnedDown = []; });
    await this.loadProfile();
  }

  #change(key, change) {
    return inTurn(async () => {
      const profile = await this.#repository.loadUserProfile(USER_ID);
      change(profile);
      await this.#repository.saveUserProfile(profile);
      emit('settings:changed', { key });
      return profile;
    });
  }

  /** The pairing button and, when a watch is paired, what its face shows: the food to use soonest */
  async #showWatch(profile) {
    if (!this.view) return;
    const store = await this.#repository.loadInventory();
    const [batch] = store?.getExpiring(profile.expiryAlertDays) ?? [];
    const item = batch && store.catalogue.findItem(batch.itemId);
    const family = item && store.catalogue.findFamily(item.familyId);
    this.view.showPairingStatus?.('watch', profile.smartwatchPaired, batch
      ? { icon: family.iconName, name: foodName(item, family), when: useByText(batch.daysUntilExpiry()) }
      : { icon: 'done', name: 'All good', when: 'Nothing going off' });
  }
}
