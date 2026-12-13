/* HardcodedDataSource «M» · diagram V3 · feature: core/data · status: built */
import { DataSource } from '../DataSource.js';

/**
 * Diagram: (new in V3)
 * Implements DataSource (diagram: DataSource <|- - HardcodedDataSource).
 *
 * Holds every collection in memory, filled from the seed files. Like the prototype, data resets on reload.
 * seedData is { collection: { id: record } }. Records go in and out as JSON copies.
 * Which field is a record's id comes from its model's schema (the field with type 'id').
 *
 * new HardcodedDataSource()                  uses every collection in core/feature-registry.js
 * new HardcodedDataSource({ collections })   uses these instead ({ name: { model, seed } }; tests)
 */
export class HardcodedDataSource extends DataSource {
  /** -Map seedData */
  seedData = {};

  #collections;
  #loaded = false;

  constructor({ collections = null } = {}) {
    super();
    this.#collections = collections;
  }

  /** +get(String collection, String id) Object */
  async get(collection, id) {
    const records = this.#records(collection);
    return Object.hasOwn(records, id) ? copy(records[id]) : null;
  }

  /** +list(String collection) List<Object> */
  async list(collection) {
    return Object.values(this.#records(collection)).map(copy);
  }

  /** +save(String collection, Object record) bool */
  async save(collection, record) {
    const records = this.#records(collection);
    const id = this.#idOf(collection, record);
    records[id] = copy(record);
    return true;
  }

  /** +remove(String collection, String id) bool */
  async remove(collection, id) {
    const records = this.#records(collection);
    if (!Object.hasOwn(records, id)) return false;
    delete records[id];
    return true;
  }

  /** +loadSeeds() void · (re)fills every collection from its seed file */
  async loadSeeds() {
    // Imported here, not at the top: features import the data layer, so a top-level import would be circular
    this.#collections ??= (await import('../../feature-registry.js')).collections;
    const data = {};
    for (const [collection, entry] of Object.entries(this.#collections)) {
      const rows = entry.seed ? ((await entry.seed()).default ?? []) : [];
      data[collection] = {};
      for (const row of rows) {
        const id = this.#idOf(collection, row);
        if (Object.hasOwn(data[collection], id)) throw new Error(`Seed for ${collection} has id '${id}' twice`);
        data[collection][id] = copy(row);
      }
    }
    this.seedData = data;
    this.#loaded = true;
  }

  #records(collection) {
    if (!this.#loaded) throw new Error('HardcodedDataSource: call loadSeeds() first');
    if (!Object.hasOwn(this.seedData, collection)) throw new Error(`Unknown collection '${collection}'`);
    return this.seedData[collection];
  }

  /** The record's id, from the field its model's schema marks type 'id'. */
  #idOf(collection, record) {
    const schema = this.#collections?.[collection]?.model?.schema ?? {};
    const field = Object.keys(schema).find((name) => schema[name].type === 'id');
    if (!field) throw new Error(`Collection '${collection}' has no model with an id field`);
    const id = record?.[field];
    if (typeof id !== 'string' || !id) throw new Error(`A ${collection} record needs its ${field} (a string)`);
    return id;
  }
}

/** A plain JSON copy: nothing outside shares an object with the store. */
const copy = (record) => JSON.parse(JSON.stringify(record));
