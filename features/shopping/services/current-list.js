/* Helper, not on class diagram · the one way the shopping list is loaded and changed: there is always a current list, and changes run one after another */
import { emit } from '../../../core/event-bus.js';
import { newId } from '../../../core/util/ids.js';
import { ShoppingList } from '../models/ShoppingList.js';

/** Every load and change waits for the one before it, so two quick taps (or an event and a tap) can't overwrite each other or make two drafts */
let last = Promise.resolve();
function inTurn(work) {
  const mine = last.then(work);
  last = mine.catch(() => {});
  return mine;
}

const newDraft = () => new ShoppingList({ listId: newId('list'), status: 'draft', lastUpdated: new Date().toISOString() });

/** The current list: the newest that isn't done. If there is none, a new empty draft is saved and returned. */
export function currentList(repository) {
  return inTurn(async () => {
    const list = await repository.loadShoppingList();
    if (list) return list;
    const draft = newDraft();
    await repository.saveShoppingList(draft);
    return draft;
  });
}

/**
 * Change the current list and save it: change(list, catalogue) alters it, or returns false to leave everything as it was.
 * An active list that ended (completed, or its last entry was taken off) is kept as done, and a new empty draft becomes current.
 * Emits 'shopping:changed' { reason } after saving; reason is 'completed' when the list ended. Resolves true if something changed.
 */
export function changeList(repository, reason, change) {
  return inTurn(async () => {
    const list = await repository.loadShoppingList() ?? newDraft();
    if (change(list, await repository.loadCatalogue()) === false) return false;
    if (list.status === 'active' && !list.entries.length) list.complete();
    list.lastUpdated = new Date().toISOString();
    await repository.saveShoppingList(list);
    const ended = list.status === 'done';
    if (ended) await repository.saveShoppingList(newDraft());
    emit('shopping:changed', { reason: ended ? 'completed' : reason });
    return true;
  });
}
