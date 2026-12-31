/* NutritionDatabase «M» · diagram V2 · feature: macros · status: built */
import { NutritionProfile } from '../models/NutritionProfile.js';
import { NUTRITION_SOURCE } from './nutrition-config.js';
import { DatabaseNutritionSource } from './DatabaseNutritionSource.js';
import { SampleNutritionSource } from './SampleNutritionSource.js';
import { UsdaNutritionSource } from './UsdaNutritionSource.js';
import { check } from './nutrition-source-contract.js';
import { ownNutrition } from './own-nutrition.js';

/** The source for each name nutrition-config.js may give. */
const SOURCES = { usda: UsdaNutritionSource, sample: SampleNutritionSource, database: DatabaseNutritionSource };

/**
 * Looks foods up in the nutrition source nutrition-config.js names (the backend's database, or the same USDA values in the frontend), and hands out NutritionProfile models.
 * Profiles come from the source, not from LocalRepository.
 * Meal prep has its own profile, from the recipe it was cooked from (item.profile, LocalRepository.loadCatalogue).
 * A food the person set their own numbers for gives those instead (own-nutrition.js).
 * new NutritionDatabase()                       the source in nutrition-config.js
 * new NutritionDatabase(source)                 another one (tests)
 * new NutritionDatabase(null, { own: false })   only what the source says (Use database values)
 */
export class NutritionDatabase {
  /** -String sourceName */
  sourceName = null;

  #source;
  #own;

  constructor(source = null, { own = true } = {}) {
    if (!source && !SOURCES[NUTRITION_SOURCE]) throw new Error(`No nutrition source called '${NUTRITION_SOURCE}' (nutrition-config.js)`);
    this.#source = check(source ?? new SOURCES[NUTRITION_SOURCE]());
    this.#own = own;
    this.sourceName = this.#source.sourceName;
  }

  /** +lookup(FoodItem item) NutritionProfile · or null when the source doesn't know the food or can't be reached */
  lookup(item) {
    const own = this.#own && item ? ownNutrition.get(item.itemId) : null;
    if (own) return new NutritionProfile(own.profile);
    if (item?.profile) return item.profile;
    if (!item || !this.isAvailable()) return null;
    const record = this.#source.lookup(item);
    return record ? new NutritionProfile(record) : null;
  }

  /** +isAvailable() bool */
  isAvailable() {
    return this.#source.isAvailable();
  }
}
