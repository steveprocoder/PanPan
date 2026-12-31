/* Helper, not on class diagram · logs food dragged to the kitchen's plate as eaten today, and takes it off again when that is undone (the prototype's drop on the plate) */
import { repository as appRepository } from '../../../core/data/LocalRepository.js';
import { on } from '../../../core/event-bus.js';
import { USER_ID, changeLog } from './current-log.js';
import { foodEntry } from './log-entries.js';
import { NutritionService } from './NutritionService.js';

/** Which entry a kitchen change made. Its id says so, as MealLogEntry has no field for it: Undo still finds it after a reload */
const entryIdOf = (transactionId) => `meal-${transactionId}`;

/**
 * followPlate({ repository, nutrition }) → stop()
 *   'inventory:food-eaten' { itemId, grams, transactionId }   an entry on today, unless macro tracking is off. The kitchen says so
 *   'inventory:undone' { transactionId }                      its entry goes, if it had one
 */
export function followPlate({ repository = appRepository, nutrition = new NutritionService() } = {}) {
  const stops = [
    on('inventory:food-eaten', ({ itemId, grams, transactionId }) => changeLog(repository, async (log) => {
      const [profile, catalogue] = await Promise.all([repository.loadUserProfile(USER_ID), repository.loadCatalogue()]);
      if (!profile?.macroTrackingEnabled) return false;
      return log.addEntry(foodEntry(catalogue.findItem(itemId), grams, { catalogue, nutrition, entryId: entryIdOf(transactionId), entrySource: 'plate' }));
    })),
    on('inventory:undone', ({ transactionId }) => changeLog(repository, (log) => log.removeEntry(entryIdOf(transactionId)))),
  ];
  return () => stops.forEach((stop) => stop());
}
