/* DataSource «M» · diagram V4 · feature: core/data · status: built */

/**
 * «interface»: every data source implements get, list, save and remove, all async.
 * Diagram: (new in V3, changed in V4)
 * Note on diagram: Hardcoded seed data for now. LocalStorageDataSource keeps data between visits. A database source replaces
 * either later without changing LocalRepository.
 * Links on the diagram:
 *   <|- - HardcodedDataSource (realization)
 *   <|- - LocalStorageDataSource (realization)
 *
 * Records are plain JSON objects with the schema's field names. A source never hands out or keeps a caller's object:
 * it copies records in and out, so nothing outside can change what it stores.
 */
export class DataSource {
  /** +get(String collection, String id) Object · the record, or null */
  async get(collection, id) {
    throw new Error('DataSource is an interface: use a source in core/data/sources/');
  }

  /** +list(String collection) List<Object> */
  async list(collection) {
    throw new Error('DataSource is an interface: use a source in core/data/sources/');
  }

  /** +save(String collection, Object record) bool · adds or replaces the record with that id */
  async save(collection, record) {
    throw new Error('DataSource is an interface: use a source in core/data/sources/');
  }

  /** +remove(String collection, String id) bool · false if there was no such record */
  async remove(collection, id) {
    throw new Error('DataSource is an interface: use a source in core/data/sources/');
  }
}
