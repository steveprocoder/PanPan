/* Helper, not on class diagram · keeps the shopping list in step with the kitchen: food that runs out goes on it, undo takes that off again, and a confirmed receipt ends it */
import { repository as appRepository } from '../../../core/data/LocalRepository.js';
import { on } from '../../../core/event-bus.js';
import { changeList } from './current-list.js';
import { entryForFamily, entryOfFamily } from './entries.js';
import { listUndo } from './list-undo.js';

/**
 * Start listening. core/app.js calls it once (index.js exports it as start), after the seeds are loaded. Returns a function that stops.
 * start({ repository }) uses another repository (tests).
 *   'inventory:ran-out'        the family goes on the current list, draft or active, unless it is there already
 *   'inventory:undone'         what that change added comes off, unless it is in the basket
 *   'ocr:receipt-confirmed'    the active list is done; a draft is left alone (the prototype's confirmShop)
 */
export function start({ repository = appRepository } = {}) {
  const stops = [
    on('inventory:ran-out', ({ familyId, transactionId }) => changeList(repository, 'ran-out', (list, catalogue) => {
      if (entryOfFamily(list, familyId)) return false;
      const entry = entryForFamily(familyId, 'ran-out', catalogue);
      if (!entry) return false;
      list.addOrMerge(entry);
      listUndo.remember(transactionId, entry.entryId);
    })),
    on('inventory:undone', ({ transactionId }) => {
      const entryId = listUndo.take(transactionId);
      if (!entryId) return;
      changeList(repository, 'undone', (list) => {
        const entry = list.entries.find((other) => other.entryId === entryId);
        if (!entry || entry.inBasket) return false;
        list.removeEntry(entryId);
      });
    }),
    on('ocr:receipt-confirmed', () => changeList(repository, 'completed', (list) => {
      if (list.status !== 'active') return false;
      list.complete();
    })),
  ];
  return () => stops.forEach((stop) => stop());
}
