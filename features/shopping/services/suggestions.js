/* Helper, not on class diagram · works out what Shopping Day suggests from the kitchen: food that ran out, is running low or is going off (the prototype's sh.out, sh.low and sh.off) */
import { OFF_DAYS } from '../../inventory/index.js';
import { ReplenishmentSuggestion } from '../models/ReplenishmentSuggestion.js';
import { entryOfFamily } from './entries.js';

/** Each row shows this many foods */
const ROW = 5;
/** Tubs made by cooking are never bought */
const MEAL_PREP = 'Meal prep';
/** The changes that use food up */
const USES = ['bin', 'plate', 'used'];

/**
 * suggestionsFor(store, list) → List<ReplenishmentSuggestion>, the rows in order: ran-out, running-low, going-off.
 * A family can be in two rows; it is accepted in both when Shopping Day's draft has it.
 */
export function suggestionsFor(store, list) {
  return [
    ...ranOut(store).slice(-ROW).map((family) => suggest('ran-out', family, list)),
    ...store.getRunningLow().slice(0, ROW).map((family) => suggest('running-low', family, list)),
    ...goingOff(store).slice(0, ROW).map((family) => suggest('going-off', family, list)),
  ];
}

/** The family a suggestion's id names: 'sug-ran-out-fam-honey' → 'fam-honey' */
export const familyOfSuggestion = (suggestionId) => /^sug-(?:ran-out|running-low|going-off)-(.+)$/.exec(suggestionId)?.[1] ?? null;

function suggest(reason, family, list) {
  const suggestion = new ReplenishmentSuggestion({
    suggestionId: `sug-${reason}-${family.familyId}`, familyId: family.familyId, reason, suggestedAmount: family.getItems()[0].usualPackSize,
  });
  if (list.status === 'draft' && entryOfFamily(list, family.familyId)) suggestion.accept();
  return suggestion;
}

const familyOf = (store, batch) => store.catalogue.findFamily(store.catalogue.findItem(batch.itemId)?.familyId);
const unique = (families) => [...new Set(families)].filter((family) => family && family.foodType !== MEAL_PREP);

/** Families with every batch used up, the most recently run out last. Ones with no change in the history (the seeds) come first */
function ranOut(store) {
  const age = (family) => {
    const ids = new Set(store.batches.filter((batch) => familyOf(store, batch) === family).map((batch) => batch.batchId));
    const at = store.transactions.findIndex((t) => !t.reversed && USES.includes(t.transactionType) && ids.has(t.batchId)); // newest first
    return at < 0 ? store.transactions.length : at;
  };
  return unique(store.batches.map((batch) => familyOf(store, batch)))
    .filter((family) => !store.getBatchesByFamily(family.familyId).length)
    .map((family) => ({ family, age: age(family) }))
    .sort((a, b) => b.age - a.age)
    .map(({ family }) => family);
}

/** Families with food within 2 days of its date, soonest first */
const goingOff = (store) => unique(store.getExpiring(OFF_DAYS).map((batch) => familyOf(store, batch)));
