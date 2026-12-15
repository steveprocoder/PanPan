/* LocalStorageDataSource «M» · diagram V4 · feature: core/data · status: stub */
import { DataSource } from '../DataSource.js';

/**
 * Diagram: (new in V4)
 * Note on diagram: Saves every collection in the browser's local storage under storageKey. The first visit starts from the seed data;
 * clear() is Reset demo.
 * Implements DataSource (diagram: DataSource <|- - LocalStorageDataSource).
 *
 * Not scheduled yet. config.js still says 'hardcoded'; when this is built, add it to SOURCES in LocalRepository.js and change config.js.
 */
export class LocalStorageDataSource extends DataSource {
  /** -String storageKey */
  storageKey = null;

  /** +get(String collection, String id) Object */
  async get(collection, id) {
    throw new Error('Not built yet: LocalStorageDataSource.get');
  }

  /** +list(String collection) List<Object> */
  async list(collection) {
    throw new Error('Not built yet: LocalStorageDataSource.list');
  }

  /** +save(String collection, Object record) bool */
  async save(collection, record) {
    throw new Error('Not built yet: LocalStorageDataSource.save');
  }

  /** +remove(String collection, String id) bool */
  async remove(collection, id) {
    throw new Error('Not built yet: LocalStorageDataSource.remove');
  }

  /** +loadSeedsIfEmpty() void */
  async loadSeedsIfEmpty() {
    throw new Error('Not built yet: LocalStorageDataSource.loadSeedsIfEmpty');
  }

  /** +clear() void */
  async clear() {
    throw new Error('Not built yet: LocalStorageDataSource.clear');
  }
}
