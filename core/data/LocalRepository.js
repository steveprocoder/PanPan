/* LocalRepository «M» · diagram V3 · feature: core/data · status: stub */
import { DATA_SOURCE } from './config.js';
import { HardcodedDataSource } from './sources/HardcodedDataSource.js';

/** The DataSource for each name config.js may give. */
const SOURCES = { hardcoded: HardcodedDataSource };

/**
 * Diagram: (changed in V3)
 * Links on the diagram:
 *   ───> DataSource [1 to 1] (association) reads and writes through
 *
 * The only code that touches data (CLAUDE.md rule 6). It reads and writes JSON records through its one DataSource,
 * and hands out models: a record becomes a model through Model.fromJSON, and a model is saved through toJSON
 * after validate(). Which model a collection holds comes from the collection registry ({ name: { model, seed } }),
 * so core/ never imports a feature's models.
 *
 * Built so far: loadUserProfile, saveUserProfile. The rest are built in the phase that needs them.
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

  /** +loadInventory() InventoryStore */
  async loadInventory() {
    throw new Error('Not built yet: LocalRepository.loadInventory');
  }

  /** +saveInventory(InventoryStore inventory) bool */
  async saveInventory(inventory) {
    throw new Error('Not built yet: LocalRepository.saveInventory');
  }

  /** +loadShoppingList() ShoppingList */
  async loadShoppingList() {
    throw new Error('Not built yet: LocalRepository.loadShoppingList');
  }

  /** +saveShoppingList(ShoppingList list) bool */
  async saveShoppingList(list) {
    throw new Error('Not built yet: LocalRepository.saveShoppingList');
  }

  /** +loadSavedRecipes() List<Recipe> */
  async loadSavedRecipes() {
    throw new Error('Not built yet: LocalRepository.loadSavedRecipes');
  }

  /** +saveRecipe(Recipe recipe) bool */
  async saveRecipe(recipe) {
    throw new Error('Not built yet: LocalRepository.saveRecipe');
  }

  /** +saveTransaction(InventoryTransaction item) bool */
  async saveTransaction(item) {
    throw new Error('Not built yet: LocalRepository.saveTransaction');
  }

  /** +saveConfirmedImport(ReelImport reelImport, Recipe recipe) bool */
  async saveConfirmedImport(reelImport, recipe) {
    throw new Error('Not built yet: LocalRepository.saveConfirmedImport');
  }

  /** +loadNutritionLog(String userId) NutritionLog */
  async loadNutritionLog(userId) {
    throw new Error('Not built yet: LocalRepository.loadNutritionLog');
  }

  /** +saveNutritionLog(String userId, NutritionLog log) bool */
  async saveNutritionLog(userId, log) {
    throw new Error('Not built yet: LocalRepository.saveNutritionLog');
  }

  /** +loadMacroGoal(String userId) MacroGoal */
  async loadMacroGoal(userId) {
    throw new Error('Not built yet: LocalRepository.loadMacroGoal');
  }

  /** +saveMacroGoal(String userId, MacroGoal goal) bool */
  async saveMacroGoal(userId, goal) {
    throw new Error('Not built yet: LocalRepository.saveMacroGoal');
  }

  /** +loadReceipts() List<Receipt> */
  async loadReceipts() {
    throw new Error('Not built yet: LocalRepository.loadReceipts');
  }

  /** +saveReceipt(Receipt receipt) bool */
  async saveReceipt(receipt) {
    throw new Error('Not built yet: LocalRepository.saveReceipt');
  }

  /** +loadUserProfile(String userId) UserProfile · null if there is no such user */
  async loadUserProfile(userId) {
    return this.#load('userProfiles', userId);
  }

  /** +saveUserProfile(UserProfile profile) bool · throws if the profile is not valid */
  async saveUserProfile(profile) {
    return this.#save('userProfiles', profile);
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

  /** Validate a model and save it as a JSON record. */
  async #save(collection, model) {
    const errors = model.validate();
    if (errors.length) throw new Error(`Can't save to ${collection}: ${errors.join('; ')}`);
    return this.source.save(collection, model.toJSON());
  }
}

/** The app's one repository, on the DataSource config.js names. app.js loads its seeds before Home opens. */
export const repository = new LocalRepository();
