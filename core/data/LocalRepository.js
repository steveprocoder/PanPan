/* LocalRepository «M» · diagram V4 · feature: core/data · status: stub */
import { DATA_SOURCE } from './config.js';
import { DatabaseDataSource } from './sources/DatabaseDataSource.js';
import { HardcodedDataSource } from './sources/HardcodedDataSource.js';
import { FoodCatalogue } from '../../shared/catalogue/services/FoodCatalogue.js';

/** The DataSource for each name config.js may give. */
const SOURCES = { hardcoded: HardcodedDataSource, database: DatabaseDataSource };

/**
 * Diagram: (changed in V3 and V4)
 * Links on the diagram:
 *   ───> DataSource [1 to 1] (association) reads and writes through
 *   - - > FoodCatalogue (dependency) loads the food catalogue
 *
 * The only code that touches data (CLAUDE.md rule 6). It reads and writes JSON records through its one DataSource,
 * and hands out models: a record becomes a model through Model.fromJSON, and a model is saved through toJSON
 * after validate(). Which model a collection holds comes from the collection registry ({ name: { model, seed } }),
 * so core/ never imports a feature's models.
 *
 * An operation that saves several records asks for all of them at once (#saveAll), so a source that can saves all or none.
 *
 * Built so far: loadUserProfile, saveUserProfile (Phase 1); loadInventory, saveInventory, saveTransaction, loadCatalogue,
 * loadStorageLocations, saveStorageLocation (Phase 2); loadReceipts, saveReceipt (Phase 3);
 * loadShoppingList, saveShoppingList (Phase 4); loadSavedRecipes, saveRecipe (Phase 5);
 * loadNutritionLog, saveNutritionLog, loadMacroGoal, saveMacroGoal (Phase 6). saveConfirmedImport is not built.
 *
 * repository                                       the app's one shared instance
 * new LocalRepository({ source, collections })     another one (tests)
 */
export class LocalRepository {
  /** -String databasePath */
  databasePath = null;

  /** -DataSource source */
  source = null;

  #collections;

  constructor({ source = null, collections = null } = {}) {
    if (!source && !SOURCES[DATA_SOURCE]) throw new Error(`No data source called '${DATA_SOURCE}' (core/data/config.js)`);
    this.source = source ?? new SOURCES[DATA_SOURCE]();
    this.#collections = collections;
  }

  /**
   * +loadInventory() InventoryStore · the kitchen, or null if there is none. Filled with its batches (used-up ones too, so undo
   * can restore them), its transactions (newest first), the cookware it lists and the food catalogue.
   */
  async loadInventory() {
    const [store] = await this.#list('inventoryStores');
    if (!store) return null;
    const mine = (record) => record.inventoryId === store.inventoryId;
    const [batches, transactions, cookware, catalogue] = await Promise.all([
      this.#list('foodBatches'), this.#list('inventoryTransactions'), this.#list('cookwareItems'), this.loadCatalogue()]);
    store.batches = batches.filter(mine);
    store.transactions = transactions.filter(mine).reverse().sort((a, b) => String(b.occurredAt ?? '').localeCompare(String(a.occurredAt ?? '')));
    store.cookware = store.cookwareIds.map((id) => cookware.find((item) => item.cookwareId === id)).filter(Boolean);
    store.catalogue = catalogue;
    return store;
  }

  /**
   * +saveInventory(InventoryStore inventory) bool · saves the store, its batches and its cookware, and removes the records
   * that are no longer in it. Throws, saving nothing, if any of them is not valid. Transactions are saved by saveTransaction().
   */
  async saveInventory(inventory) {
    const parts = [['inventoryStores', inventory], ...inventory.batches.map((batch) => ['foodBatches', batch]), ...inventory.cookware.map((item) => ['cookwareItems', item])];
    for (const [collection, model] of parts) this.#check(collection, model);
    const batchIds = new Set(inventory.batches.map((batch) => batch.batchId));
    const [records, before] = await Promise.all([this.source.list('foodBatches'), this.source.get('inventoryStores', inventory.inventoryId)]);
    return this.#saveAll(parts, [
      ...records.filter((record) => record.inventoryId === inventory.inventoryId && !batchIds.has(record.batchId)).map((record) => ['foodBatches', record.batchId]),
      ...(before?.cookwareIds ?? []).filter((id) => !inventory.cookwareIds.includes(id)).map((id) => ['cookwareItems', id]),
    ]);
  }

  /**
   * +loadShoppingList() ShoppingList · the newest list that isn't done, with its entries in the order they were added, or null if
   * there is none. Each entry holds its FoodItem from the catalogue, if it has one.
   */
  async loadShoppingList() {
    const [lists, entries, catalogue] = await Promise.all([this.#list('shoppingLists'), this.#list('shoppingListEntries'), this.loadCatalogue()]);
    const [list] = lists.filter((l) => l.status !== 'done').reverse().sort((a, b) => String(b.lastUpdated ?? '').localeCompare(String(a.lastUpdated ?? '')));
    if (!list) return null;
    list.entries = entries.filter((entry) => entry.listId === list.listId);
    for (const entry of list.entries) entry.item = catalogue.findItem(entry.itemId);
    return list;
  }

  /** +saveShoppingList(ShoppingList list) bool · saves the list and its entries, and removes the entries that were taken off it. Throws, saving nothing, if any is not valid */
  async saveShoppingList(list) {
    const parts = [['shoppingLists', list], ...list.entries.map((entry) => ['shoppingListEntries', entry])];
    for (const [collection, model] of parts) this.#check(collection, model);
    const kept = new Set(list.entries.map((entry) => entry.entryId));
    const gone = (await this.source.list('shoppingListEntries')).filter((record) => record.listId === list.listId && !kept.has(record.entryId));
    return this.#saveAll(parts, gone.map((record) => ['shoppingListEntries', record.entryId]));
  }

  /** +loadSavedRecipes() List<Recipe> · the recipes with saved true, with their ingredients and steps; the one added last comes first */
  async loadSavedRecipes() {
    const [recipes, ingredients, steps] = await Promise.all([this.#list('recipes'), this.#list('recipeIngredients'), this.#list('recipeSteps')]);
    const saved = recipes.filter((recipe) => recipe.saved).reverse();
    for (const recipe of saved) {
      const mine = (part) => part.recipeId === recipe.recipeId;
      recipe.ingredients = ingredients.filter(mine);
      recipe.steps = steps.filter(mine);
    }
    return saved;
  }

  /** +saveRecipe(Recipe recipe) bool · saves the recipe with its ingredients and steps, and removes the ones that were taken off it. Throws, saving nothing, if any is not valid */
  async saveRecipe(recipe) {
    const parts = [['recipes', recipe], ...recipe.ingredients.map((ingredient) => ['recipeIngredients', ingredient]), ...recipe.steps.map((step) => ['recipeSteps', step])];
    for (const [collection, model] of parts) this.#check(collection, model);
    const gone = [];
    for (const [collection, idField, models] of [['recipeIngredients', 'ingredientId', recipe.ingredients], ['recipeSteps', 'stepId', recipe.steps]]) {
      const kept = new Set(models.map((model) => model[idField]));
      for (const record of await this.source.list(collection)) {
        if (record.recipeId === recipe.recipeId && !kept.has(record[idField])) gone.push([collection, record[idField]]);
      }
    }
    return this.#saveAll(parts, gone);
  }

  /** +saveTransaction(InventoryTransaction item) bool · throws if it is not valid */
  async saveTransaction(item) {
    return this.#save('inventoryTransactions', item);
  }

  /** +saveConfirmedImport(ReelImport reelImport, Recipe recipe) bool */
  async saveConfirmedImport(reelImport, recipe) {
    throw new Error('Not built yet: LocalRepository.saveConfirmedImport');
  }

  /** +loadNutritionLog(String userId) NutritionLog · their food log with its entries, or null if they have logged nothing yet */
  async loadNutritionLog(userId) {
    const [logs, entries] = await Promise.all([this.#list('nutritionLogs'), this.#list('mealLogEntries')]);
    const log = logs.find((other) => other.userId === userId);
    if (!log) return null;
    log.entries = entries.filter((entry) => entry.logId === log.logId);
    return log;
  }

  /** +saveNutritionLog(String userId, NutritionLog log) bool · saves the log and its entries, and removes the entries that were taken out. Throws, saving nothing, if any is not valid or the log is someone else's */
  async saveNutritionLog(userId, log) {
    if (log.userId !== userId) throw new Error('A food log can only be saved for the person it belongs to');
    const parts = [['nutritionLogs', log], ...log.entries.map((entry) => ['mealLogEntries', entry])];
    for (const [collection, model] of parts) this.#check(collection, model);
    const kept = new Set(log.entries.map((entry) => entry.entryId));
    const gone = [];
    for (const record of await this.source.list('mealLogEntries')) {
      if (record.logId === log.logId && !kept.has(record.entryId)) gone.push(['mealLogEntries', record.entryId]);
    }
    return this.#saveAll(parts, gone);
  }

  /** +loadMacroGoal(String userId) MacroGoal · null if they haven't set one */
  async loadMacroGoal(userId) {
    return (await this.#list('macroGoals')).find((goal) => goal.userId === userId) ?? null;
  }

  /** +saveMacroGoal(String userId, MacroGoal goal) bool · throws if the goal is not valid, or is someone else's */
  async saveMacroGoal(userId, goal) {
    if (goal.userId !== userId) throw new Error('Goals can only be saved for the person they belong to');
    return this.#save('macroGoals', goal);
  }

  /**
   * +loadReceipts() List<Receipt> · every receipt with its lines (all the printed ones, in the order they were saved), newest purchase
   * first; of two bought on one day, the one saved later comes first
   */
  async loadReceipts() {
    const [receipts, lines] = await Promise.all([this.#list('receipts'), this.#list('receiptLines')]);
    for (const line of lines) receipts.find((receipt) => receipt.receiptId === line.receiptId)?.addLine(line);
    return receipts.reverse().sort((a, b) => String(b.purchaseDate ?? '').localeCompare(String(a.purchaseDate ?? '')));
  }

  /** +saveReceipt(Receipt receipt) bool · saves the receipt and its lines, and removes the lines that were taken off it. Throws, saving nothing, if any is not valid */
  async saveReceipt(receipt) {
    const parts = [['receipts', receipt], ...receipt.lines.map((line) => ['receiptLines', line])];
    for (const [collection, model] of parts) this.#check(collection, model);
    const kept = new Set(receipt.lines.map((line) => line.lineId));
    const gone = (await this.source.list('receiptLines')).filter((record) => record.receiptId === receipt.receiptId && !kept.has(record.lineId));
    return this.#saveAll(parts, gone.map((record) => ['receiptLines', record.lineId]));
  }

  /** +loadUserProfile(String userId) UserProfile · null if there is no such user */
  async loadUserProfile(userId) {
    return this.#load('userProfiles', userId);
  }

  /** +saveUserProfile(UserProfile profile) bool · throws if the profile is not valid */
  async saveUserProfile(profile) {
    return this.#save('userProfiles', profile);
  }

  /** +loadCatalogue() FoodCatalogue · every food family with its items, and the person's own meal prep, whose items hold their NutritionProfile (meal-prep-food.js) */
  async loadCatalogue() {
    const hasProfiles = 'mealPrepProfiles' in await this.#registry(); // a test may leave the macros out
    const [families, items, ownFamilies, ownItems, profiles] = await Promise.all([
      this.#list('foodFamilies'), this.#list('foodItems'), this.#list('mealPrepFamilies'), this.#list('mealPrepItems'), hasProfiles ? this.#list('mealPrepProfiles') : []]);
    for (const item of ownItems) item.profile = profiles.find((profile) => profile.profileId === item.profileId) ?? null;
    const all = [...families, ...ownFamilies];
    const byId = new Map(all.map((family) => [family.familyId, family]));
    for (const item of [...items, ...ownItems]) byId.get(item.familyId)?.addItem(item);
    return new FoodCatalogue(all);
  }

  /** +loadStorageLocations() List<StorageLocation> · every place food is kept, in display order */
  async loadStorageLocations() {
    return (await this.#list('storageLocations')).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  /** +saveStorageLocation(StorageLocation location) bool · for renaming a shelf */
  async saveStorageLocation(location) {
    return this.#save('storageLocations', location);
  }

  /* ---- Private helpers: every load and save goes through these ---- */

  /** The collection registry, from core/feature-registry.js unless one was given. */
  async #registry() {
    // Imported here, not at the top: features import the data layer, so a top-level import would be circular
    this.#collections ??= (await import('../feature-registry.js')).collections;
    return this.#collections;
  }

  /** The model class a collection holds. */
  async #modelOf(collection) {
    const model = (await this.#registry())[collection]?.model;
    if (!model) throw new Error(`Unknown collection '${collection}'`);
    return model;
  }

  /** One record as a model, or null. */
  async #load(collection, id) {
    const Model = await this.#modelOf(collection);
    const record = await this.source.get(collection, id);
    return record ? Model.fromJSON(record) : null;
  }

  /** Every record of a collection, as models. */
  async #list(collection) {
    const Model = await this.#modelOf(collection);
    return (await this.source.list(collection)).map((record) => Model.fromJSON(record));
  }

  /** Throws, with every problem, if a model is not valid. */
  #check(collection, model) {
    const errors = model.validate();
    if (errors.length) throw new Error(`Can't save to ${collection}: ${errors.join('; ')}`);
  }

  /** Take records out ([collection, id] each) and save models ([collection, model] each, already checked), all asked for at once */
  async #saveAll(parts, gone = []) {
    await Promise.all([...gone.map(([collection, id]) => this.source.remove(collection, id)), ...parts.map(([collection, model]) => this.source.save(collection, model.toJSON()))]);
    return true;
  }

  /** Validate a model and save it as a JSON record. */
  async #save(collection, model) {
    this.#check(collection, model);
    return this.source.save(collection, model.toJSON());
  }
}

/** The app's one repository, on the DataSource config.js names. app.js fills it before Home opens. */
export const repository = new LocalRepository();
