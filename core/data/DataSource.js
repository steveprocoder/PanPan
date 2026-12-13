/* DataSource «M» · diagram V3 · feature: core/data · status: stub */

/**
 * «interface»: every data source implements get, list, save and remove, all async.
 * Diagram: (new in V3)
 * Note on diagram: Hardcoded seed data for now. A database source replaces HardcodedDataSource later without changing LocalRepository.
 * Links on the diagram:
 *   <|- - HardcodedDataSource (realization)
 */
export class DataSource {
  /** +get(String collection, String id) Object */
  async get(collection, id) {
    throw new Error('Not built yet: DataSource.get');
  }

  /** +list(String collection) List<Object> */
  async list(collection) {
    throw new Error('Not built yet: DataSource.list');
  }

  /** +save(String collection, Object record) bool */
  async save(collection, record) {
    throw new Error('Not built yet: DataSource.save');
  }

  /** +remove(String collection, String id) bool */
  async remove(collection, id) {
    throw new Error('Not built yet: DataSource.remove');
  }
}
