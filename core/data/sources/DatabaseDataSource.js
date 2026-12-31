/* Helper, not on class diagram · the DataSource for the backend's SQLite database: the logged-in account's records, and the food catalogue everyone shares */
import { DataSource } from '../DataSource.js';
import { api as appApi } from '../api.js';
import { recordId } from '../record-id.js';
import { emit } from '../../event-bus.js';

/**
 * load() fetches everything once, so reading is instant. A change goes to the server first and is kept here only when the server has it:
 * what the app shows is what is stored. LocalRepository saves a whole kitchen at a time, so a record that hasn't changed isn't sent.
 * Changes asked for together (Promise.all) go as one request, which the server saves whole or not at all: a lost connection can't
 * leave half of them behind.
 *
 * When a change can't be saved it throws, after telling core/app.js:
 *   data:not-saved    {}   the server couldn't be reached, or refused
 *   data:logged-out   {}   the login has run out
 *
 * new DatabaseDataSource()                       the app's
 * new DatabaseDataSource({ collections, api })   others (tests)
 */
export class DatabaseDataSource extends DataSource {
  #collections;
  #api;
  #data = null;
  #together = null; // the changes asked for just now, about to be sent

  constructor({ collections = null, api = appApi } = {}) {
    super();
    this.#collections = collections;
    this.#api = api;
  }

  /** (Re)load every record of the logged-in account */
  async load() {
    // Imported here, not at the top: features import the data layer, so a top-level import would be circular
    this.#collections ??= (await import('../../feature-registry.js')).collections;
    const loaded = await this.#api('GET', 'data');
    this.#data = new Map(Object.keys(this.#collections).map((name) =>
      [name, new Map((loaded[name] ?? []).map((record) => [recordId(this.#collections, name, record), JSON.stringify(record)]))]));
  }

  /** Empty the account's kitchen, lists, receipts and saved recipes for good, and put the settings back to the start */
  async clear() {
    await this.#send('POST', 'data/reset');
    await this.load();
  }

  async get(collection, id) {
    const record = this.#records(collection).get(id);
    return record ? JSON.parse(record) : null;
  }

  async list(collection) {
    return [...this.#records(collection).values()].map((record) => JSON.parse(record));
  }

  async save(collection, record) {
    const records = this.#records(collection);
    const id = recordId(this.#collections, collection, record);
    const text = JSON.stringify(record);
    if (records.get(id) === text) return true;
    await this.#change({ method: 'PUT', collection, id, record: JSON.parse(text) });
    records.set(id, text);
    return true;
  }

  async remove(collection, id) {
    const records = this.#records(collection);
    if (!records.has(id)) return false;
    await this.#change({ method: 'DELETE', collection, id });
    return records.delete(id);
  }

  #records(collection) {
    if (!this.#data) throw new Error('DatabaseDataSource: call load() first');
    if (!this.#data.has(collection)) throw new Error(`Unknown collection '${collection}'`);
    return this.#data.get(collection);
  }

  /** Sends the change with the others asked for at this moment. All of them are saved, or all of them throw */
  #change(change) {
    if (!this.#together) {
      const changes = [];
      // setTimeout: every change asked for in this turn, also after a read of what is loaded, joins in before it runs
      const sent = new Promise((resolve) => setTimeout(resolve)).then(() => {
        this.#together = null;
        if (changes.length > 1) return this.#send('POST', 'data/changes', { changes });
        const [{ method, collection, id, record }] = changes;
        return this.#send(method, pathOf(collection, id), record);
      });
      this.#together = { changes, sent };
    }
    this.#together.changes.push(change);
    return this.#together.sent;
  }

  async #send(method, path, body) {
    try {
      return await this.#api(method, path, body);
    } catch (error) {
      emit(error.status === 401 ? 'data:logged-out' : 'data:not-saved', {});
      throw error;
    }
  }
}

const pathOf = (collection, id) => `data/${collection}/${encodeURIComponent(id)}`;
