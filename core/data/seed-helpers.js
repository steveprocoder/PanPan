/* Helper, not on class diagram · helpers for seed files: inDays(n) for dates relative to today, newId(prefix) for new ids */
import { addDays, today } from '../util/dates.js';

export { newId } from '../util/ids.js';

/** Today plus n days as 'YYYY-MM-DD'; inDays(-1) is yesterday, so seeded food never goes stale. */
export const inDays = (n) => addDays(today(), n);
