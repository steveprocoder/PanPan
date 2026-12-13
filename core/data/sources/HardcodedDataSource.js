/* HardcodedDataSource «M» · diagram V3 · feature: core/data · status: stub */
import { DataSource } from '../DataSource.js';

/**
 * Diagram: (new in V3)
 * Implements DataSource (diagram: DataSource <|- - HardcodedDataSource).
 */
export class HardcodedDataSource extends DataSource {
  /** -Map seedData */
  seedData = {};

  /** +get(String collection, String id) Object */
  async get(collection, id) {
    throw new Error('Not built yet: HardcodedDataSource.get');
  }

  /** +list(String collection) List<Object> */
  async list(collection) {
    throw new Error('Not built yet: HardcodedDataSource.list');
  }

  /** +save(String collection, Object record) bool */
  async save(collection, record) {
    throw new Error('Not built yet: HardcodedDataSource.save');
  }

  /** +remove(String collection, String id) bool */
  async remove(collection, id) {
    throw new Error('Not built yet: HardcodedDataSource.remove');
  }

  /** +loadSeeds() void */
  async loadSeeds() {
    throw new Error('Not built yet: HardcodedDataSource.loadSeeds');
  }
}
