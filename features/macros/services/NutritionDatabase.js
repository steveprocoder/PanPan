/* NutritionDatabase «M» · diagram V2 · feature: macros · status: built */
import { NutritionProfile } from '../models/NutritionProfile.js';
import { NUTRITION_SOURCE } from './nutrition-config.js';
import { DatabaseNutritionSource } from './DatabaseNutritionSource.js';
import { SampleNutritionSource } from './SampleNutritionSource.js';
import { check } from './nutrition-source-contract.js';

/** The source for each name nutrition-config.js may give. */
const SOURCES = { sample: SampleNutritionSource, database: DatabaseNutritionSource };

/**
 * Looks foods up in the nutrition source nutrition-config.js names (the backend's database, or sample data), and hands out NutritionProfile models.
 * Profiles come from the source, not from LocalRepository.
 * new NutritionDatabase()          the source in nutrition-config.js
 * new NutritionDatabase(source)    another one (tests)
 */
export class NutritionDatabase {
  /** -String sourceName */
  sourceName = null;

  #source;

  constructor(source = null) {
    if (!source && !SOURCES[NUTRITION_SOURCE]) throw new Error(`No nutrition source called '${NUTRITION_SOURCE}' (nutrition-config.js)`);
    this.#source = check(source ?? new SOURCES[NUTRITION_SOURCE]());
    this.sourceName = this.#source.sourceName;
  }

  /** +lookup(FoodItem item) NutritionProfile · or null when the source doesn't know the food or can't be reached */
  lookup(item) {
    if (!item || !this.isAvailable()) return null;
    const record = this.#source.lookup(item);
    return record ? new NutritionProfile(record) : null;
  }

  /** +isAvailable() bool */
  isAvailable() {
    return this.#source.isAvailable();
  }
}
