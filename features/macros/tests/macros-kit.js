/* Helper, not on class diagram · what the macros tests share */
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';

/** The demo's data, or with `fresh` a new account's: no goals and no log */
export async function repositoryFor({ fresh = false } = {}) {
  const none = async () => ({ default: [] });
  const changed = fresh ? Object.fromEntries(['macroGoals', 'nutritionLogs', 'mealLogEntries'].map((name) => [name, { ...collections[name], seed: none }])) : {};
  const all = { ...collections, ...changed };
  const source = new HardcodedDataSource({ collections: all });
  await source.loadSeeds();
  return new LocalRepository({ source, collections: all });
}
