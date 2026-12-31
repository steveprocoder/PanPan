/* MacroController «C» · diagram V2 · feature: macros · status: built */
import { Controller } from '../../../core/base/Controller.js';
import { repository as appRepository } from '../../../core/data/LocalRepository.js';
import { emit, on } from '../../../core/event-bus.js';
import { router } from '../../../core/router.js';
import { addDays, today } from '../../../core/util/dates.js';
import { newId } from '../../../core/util/ids.js';
import { foodName } from '../../../shared/catalogue/services/food-text.js';
import { MacroEstimate } from '../models/MacroEstimate.js';
import { MacroGoal } from '../models/MacroGoal.js';
import { NutritionLog } from '../models/NutritionLog.js';
import { NutritionService } from '../services/NutritionService.js';
import { aboutScene, foundFood, labelFood, stepped, typedFood } from '../services/about-to-add.js';
import { USER_ID, changeLog, inTurn } from '../services/current-log.js';
import { MOST_DAYS_AGO, entryRow, loggedWords, longDayName, shortDayName, totalsScene, weekScene } from '../services/day-scene.js';
import { DEFAULT_GOALS } from '../services/default-goals.js';
import { foodEntry, newEntry } from '../services/log-entries.js';

import { complete, scaled } from '../services/portions.js';

/** Search shows this many foods */
const MOST_SUGGESTIONS = 4;
/** "How much" of something eaten: ½ to 20 portions */
const PORTIONS = { least: 0.5, most: 20 };

/**
 * Links on the diagram:
 *   ───> NutritionLog (association) manages meal entries
 *   - - > NutritionService (dependency) calculates portion macros
 *   - - > FoodCatalogue (dependency) finds foods
 *   - - > LocalRepository (dependency) loads and saves per user
 *
 * The controller of My Macros (route macros). Home, Settings and Meal done have their own one, for loadDay, loadGoal, setGoal,
 * previewRecipePortion and logCookedPortion. Every operation is async, as the data is. What is logged goes on the day My Macros shows: now
 * for today, noon for an earlier day. Without a mealType it is worked out from that time. Food dragged to the plate is logged by
 * services/plate-listener.js.
 *
 * The views' second argument, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is):
 *   showDailySummary     { day, canBack, canForward, earlier(), later(), message }
 *   showGoalProgress     totalsScene()'s fields
 *   showWeeklyTrend      weekScene()'s fields, and chosen (days ago) and open(daysAgo)
 *   message              the last food logged: { id, icon, text, sub, onUndo() }, or null
 *   MealLogView's        in its header
 *
 * new MacroController()                              the app's repository and nutrition source
 * new MacroController({ repository, nutrition })     others (tests)
 */
export class MacroController extends Controller {
  #repository;
  #nutrition;
  #daysAgo = 0;
  /** The food about to be added, the entry whose How much is open, and the last message */
  #about = null;
  #open = null;
  #message = null;
  /** What was loaded last, so a tap can change it at once and be saved after */
  #log = null;
  #goal = null;
  #catalogue = null;
  /** Counts loads and changes: a load that was overtaken shows nothing */
  #turn = 0;
  #stop = [];

  constructor({ repository = appRepository, nutrition = new NutritionService() } = {}) {
    super();
    this.#repository = repository;
    this.#nutrition = nutrition;
  }

  /** My Macros opens, on today */
  async enter() {
    this.#stop = [
      on('macros:changed', () => this.#show()),
      on('ocr:label-read', (label) => this.#scanned(label)),
    ];
    await this.#show();
  }

  /** Back on top: the goals may have changed, or macro tracking was turned off, and then there is no My Macros to go back to */
  async resume() {
    if (await this.#isTracking()) await this.#show();
    else router.backWhenIdle();
  }

  leave() {
    for (const stop of this.#stop.splice(0)) stop();
  }

  /** What was logged last, to say with Undo: { id, icon, text, sub, onUndo() }, or null. Not on V4: Meal done reads it, as it has no `scene` of this controller */
  get message() {
    return this.#message;
  }

  /** +loadDay(Date date) DailyMacroSummary · 'YYYY-MM-DD'; nothing eaten is a day of zeros */
  async loadDay(date) {
    return (await this.#loadLog()).getDailySummary(date);
  }

  /** +loadTrend(Date from, Date to) List<DailyMacroSummary> · every day, both included */
  async loadTrend(from, to) {
    return (await this.#loadLog()).getRangeSummaries(from, to);
  }

  /** +loadGoal() MacroGoal · the usual goals until the person sets their own */
  async loadGoal() {
    return await this.#repository.loadMacroGoal(USER_ID) ?? new MacroGoal({ goalId: newId('goal'), userId: USER_ID, ...DEFAULT_GOALS });
  }

  /** +setGoal(MacroGoal goal) bool · false, saving nothing, when a goal is too low or too high */
  async setGoal(goal) {
    const errors = goal.validate();
    this.view?.showValidationErrors?.(errors);
    if (errors.length) return false;
    return inTurn(async () => {
      const saved = await this.#repository.saveMacroGoal(USER_ID, goal);
      emit('macros:changed', {});
      return saved;
    });
  }

  /** +previewRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate · null while macro tracking is off: then no screen shows macros */
  async previewRecipePortion(recipe, servingsEaten) {
    if (!await this.#isTracking()) return null;
    await this.#findFoods(recipe);
    return this.#nutrition.forRecipePortion(recipe, servingsEaten);
  }

  /** +logRecipePortion(Recipe recipe, float servingsEaten, String mealType) MealLogEntry */
  async logRecipePortion(recipe, servingsEaten, mealType) {
    return this.#logMeal(recipe, servingsEaten, { mealType, entrySource: 'recipe' });
  }

  /** +logCookedPortion(CookingSession session, float servingsEaten, String mealType) MealLogEntry · null, logging nothing, when it is in the log already (a cooked meal is logged once) or macro tracking is off */
  async logCookedPortion(session, servingsEaten, mealType) {
    return this.#logMeal(session.recipe, servingsEaten, { mealType, entrySource: 'cooked', sessionId: session.sessionId });
  }

  /** +logFood(String itemId, float grams, String mealType) MealLogEntry */
  async logFood(itemId, grams, mealType) {
    const catalogue = await this.#repository.loadCatalogue();
    return this.#add(foodEntry(catalogue.findItem(itemId), grams, { catalogue, nutrition: this.#nutrition, mealType, at: this.#at() }));
  }

  /** +logManualEntry(MacroValues values, String description, String mealType) MealLogEntry · one portion of something typed in */
  async logManualEntry(values, description, mealType) {
    return this.#add(newEntry({ description, estimate: complete(values), mealType, portionAmount: 1, portionUnit: 'portion', entrySource: 'typed', at: this.#at() }));
  }

  /** +editEntry(MealLogEntry entry) bool · false if it has gone */
  async editEntry(entry) {
    return changeLog(this.#repository, (log) => log.updateEntry(entry));
  }

  /** +deleteEntry(String entryId) bool · false if it has gone */
  async deleteEntry(entryId) {
    return changeLog(this.#repository, (log) => log.removeEntry(entryId));
  }

  async #isTracking() {
    return (await this.#repository.loadUserProfile(USER_ID))?.macroTrackingEnabled ?? true;
  }

  async #loadLog() {
    return await this.#repository.loadNutritionLog(USER_ID) ?? new NutritionLog({ userId: USER_ID });
  }

  /** Now, or noon on the earlier day My Macros shows */
  #at() {
    return this.#daysAgo ? new Date(`${this.#day()}T12:00:00`) : new Date();
  }

  #day() {
    return addDays(today(), -this.#daysAgo);
  }

  /** A recipe from a list has no foods filled in yet; one that is open has */
  async #findFoods(recipe) {
    const missing = recipe.getIngredients().filter((ingredient) => ingredient.itemId && !ingredient.item);
    if (!missing.length) return;
    const catalogue = await this.#repository.loadCatalogue();
    for (const ingredient of missing) ingredient.item = catalogue.findItem(ingredient.itemId);
  }

  /** Its name, amount and macros are kept in the entry: a made-up recipe may be gone tomorrow. Its picture is the recipe's first food */
  async #logMeal(recipe, servingsEaten, fields) {
    const estimate = await this.previewRecipePortion(recipe, servingsEaten);
    if (!estimate) return null;
    return this.#add(newEntry({
      ...fields, description: recipe.title, estimate, portionAmount: servingsEaten, portionUnit: 'portion', recipeId: recipe.recipeId,
      itemId: recipe.getIngredients().find((ingredient) => ingredient.itemId)?.itemId ?? null, at: this.#at(),
    }));
  }

  /** Save a new entry and say so. Null, saving nothing, for a cooked meal that is there already, or with macro tracking off */
  async #add(entry) {
    if (!await this.#isTracking()) return null;
    const saved = await changeLog(this.#repository, (log) => {
      if (entry.sessionId && log.entries.some((other) => other.sessionId === entry.sessionId)) return false;
      log.addEntry(entry);
    });
    if (!saved) return null;
    this.#about = null;
    const icon = iconOf(entry, await this.#repository.loadCatalogue());
    this.#message = { id: entry.entryId, icon, ...loggedWords(entry, this.#daysAgo), onUndo: () => this.#undo(entry.entryId) };
    await this.#show();
    return entry;
  }

  async #undo(entryId) {
    this.#message = null;
    await this.deleteEntry(entryId);
  }

  /* ---- My Macros ---- */

  /** Load the day again and show it, unless something newer is on its way */
  async #show() {
    if (!this.view?.showDailySummary) return;
    this.#turn += 1;
    const turn = this.#turn;
    const [log, goal, catalogue] = await Promise.all([this.#loadLog(), this.loadGoal(), this.#repository.loadCatalogue()]);
    if (turn !== this.#turn) return;
    this.#log = log;
    this.#goal = goal;
    this.#catalogue = catalogue;
    this.#draw();
  }

  /** Show what is loaded, for the chosen day */
  #draw() {
    const day = this.#day();
    const summary = this.#log.getDailySummary(day);
    const targets = this.#goal.getTargets();
    this.view.showDailySummary(summary, {
      day: longDayName(this.#daysAgo), canBack: this.#daysAgo < MOST_DAYS_AGO, canForward: this.#daysAgo > 0,
      earlier: () => this.#goTo(this.#daysAgo + 1), later: () => this.#goTo(this.#daysAgo - 1), message: this.#message,
    });
    this.view.showGoalProgress(summary.getTotals(), targets, totalsScene(summary.getTotals(), targets));
    if (summary.hasIncompleteEntries()) this.view.showIncompleteTotalsNotice();
    const week = this.#log.getRangeSummaries(addDays(today(), -MOST_DAYS_AGO), today());
    this.view.showWeeklyTrend(week, { ...weekScene(week, targets.energyKcal), chosen: this.#daysAgo, open: (daysAgo) => this.#goTo(daysAgo) });
    this.#drawLog(day);
  }

  /** The adding cards and the eaten list, in MealLogView */
  #drawLog(day) {
    const { mealLog } = this.view;
    if (!mealLog) return;
    const entries = this.#log.getEntriesForDate(day);
    mealLog.showEntryEditor(entries.find((entry) => entry.entryId === this.#open) ?? null, {
      addTo: shortDayName(this.#daysAgo),
      rows: entries.map((entry) => ({ ...entryRow(entry, iconOf(entry, this.#catalogue)), canLess: entry.portionAmount > PORTIONS.least, canMore: entry.portionAmount < PORTIONS.most })),
      adding: Boolean(this.#about),
      actions: this.#actions(),
    });
    if (!this.#about) return;
    const about = aboutScene(this.#about);
    mealLog.showPortionPicker(this.#about.portionUnit, about);
    mealLog.showMacroPreview(scaled(this.#about.one, this.#about.portions), about);
    if (about.missing.length) mealLog.showMissingNutritionPrompt(about.missing);
  }

  /** What MealLogView's buttons do */
  #actions() {
    return {
      search: (text) => this.#search(text),
      pick: (itemId) => this.#setAbout(foundFood(this.#catalogue.findItem(itemId), { catalogue: this.#catalogue, nutrition: this.#nutrition })),
      read: typedFood,
      type: ({ values, description }) => this.logManualEntry(values, description),
      scan: () => {
        this.#setAbout(null);
        return router.go('scan-label', { mode: 'food' });
      },
      lessOfIt: () => this.#setAbout({ ...this.#about, portions: stepped(this.#about.portions, -0.5) }),
      moreOfIt: () => this.#setAbout({ ...this.#about, portions: stepped(this.#about.portions, 0.5) }),
      drop: () => this.#setAbout(null),
      add: () => this.#addAbout(),
      toggle: (entryId) => {
        this.#open = this.#open === entryId ? null : entryId;
        this.#draw();
      },
      less: (entryId) => this.#eatMore(entryId, -0.5),
      more: (entryId) => this.#eatMore(entryId, 0.5),
      remove: (entryId) => this.#remove(entryId),
    };
  }

  #goTo(daysAgo) {
    this.#daysAgo = Math.max(0, Math.min(MOST_DAYS_AGO, daysAgo));
    this.#draw();
  }

  /** The best matches, best first: [{ itemId, icon, label }]. A family with several items gives its first one, named in full */
  #search(text) {
    return this.#catalogue.search(text).slice(0, MOST_SUGGESTIONS).map((item) => {
      const family = this.#catalogue.findFamily(item.familyId);
      return { itemId: item.itemId, icon: family.iconName, label: foodName(item, family) };
    });
  }

  #setAbout(about) {
    this.#about = about;
    this.#draw();
  }

  async #addAbout() {
    const about = this.#about;
    if (!about) return;
    this.#about = null; // a second tap must not add it twice
    try {
      await this.#logAbout(about);
    } catch (error) {
      this.#about ??= about; // not saved: it is still there, to try again
      throw error;
    }
  }

  async #logAbout(about) {
    if (!about.label) {
      const item = this.#catalogue.findItem(about.itemId);
      await this.logFood(item.itemId, item.toGrams(Number.parseFloat(about.portionUnit)) * about.portions);
      return;
    }
    await this.#add(newEntry({
      description: about.name, itemId: about.itemId, portionAmount: about.portions, portionUnit: about.portionUnit, entrySource: 'label',
      estimate: scaled(about.one, about.portions), at: this.#at(),
    }));
  }

  /** How much of something eaten: its macros go with it. Shown at once, and saved after */
  async #eatMore(entryId, by) {
    const entry = this.#log.entries.find((other) => other.entryId === entryId);
    if (!entry) return;
    const portions = Math.max(PORTIONS.least, Math.min(PORTIONS.most, Math.round((entry.portionAmount + by) * 2) / 2));
    const now = new MacroEstimate({ status: entry.estimateStatus, missingInputs: [], knownValues: entry.getMacroSnapshot().scale(portions / entry.portionAmount).toJSON() });
    entry.replacePortion(portions, now);
    await this.#change(() => this.editEntry(entry));
  }

  async #remove(entryId) {
    this.#log.removeEntry(entryId);
    if (this.#open === entryId) this.#open = null;
    await this.#change(() => this.deleteEntry(entryId));
  }

  /** Show what a tap changed, save it, and show what was saved */
  async #change(save) {
    this.#turn += 1;
    this.#draw();
    try {
      await save();
    } finally {
      await this.#show();
    }
  }

  /** A food label was read on the Scan screen, which My Macros opened: it is the food about to be added */
  #scanned(label) {
    if (label.mode === 'food' && this.#catalogue) this.#setAbout(labelFood(label, this.#catalogue));
  }
}

/** An entry has no picture of its own: its food's, or the list for something typed in */
function iconOf(entry, catalogue) {
  const item = entry.itemId ? catalogue.findItem(entry.itemId) : null;
  return (item && catalogue.findFamily(item.familyId)?.iconName) || 'list';
}
