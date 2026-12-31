/* Helper, not on class diagram · the one way the food log is changed: it starts with its first entry, and changes run one after another */
import { emit } from '../../../core/event-bus.js';
import { newId } from '../../../core/util/ids.js';
import { NutritionLog } from '../models/NutritionLog.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
export const USER_ID = 'user-1';

/** Every change waits for the one before it, so two quick taps (or an event and a tap) can't overwrite each other */
let last = Promise.resolve();
export function inTurn(work) {
  const mine = last.then(work);
  last = mine.catch(() => {});
  return mine;
}

/**
 * Change the food log and save it: change(log) alters it, or returns false to leave everything as it was. It may be async.
 * Emits 'macros:changed' {} after saving. Resolves true if something changed.
 */
export function changeLog(repository, change) {
  return inTurn(async () => {
    const log = await repository.loadNutritionLog(USER_ID) ?? new NutritionLog({ logId: newId('log'), userId: USER_ID });
    if (await change(log) === false) return false;
    await repository.saveNutritionLog(USER_ID, log);
    emit('macros:changed', {});
    return true;
  });
}
