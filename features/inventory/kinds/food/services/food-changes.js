/* Helper, not on class diagram · how a change to the kitchen reads in the history and in the message after it (the prototype's hx rows and msg) */
import { MEAL_PREP, amtText, foodName, timeText, useByText } from './food-text.js';

const UNDOING = { bin: 'binning', plate: 'eating', used: 'using up', add: 'adding', edit: 'changing' };
/** An edit is "Updated" in its message, as in the prototype; the rest use the transaction's own words */
const MESSAGE = { edit: 'Updated' };

/**
 * changeWords(transaction, { store }) → { icon, name, time, undoLabel, text, sub, locationId }
 *   text, sub    the message: 'Binned banana' and '×6', 'Updated milk' and '1 l · Tomorrow'
 *   locationId   set for added food instead of sub: the screen says where it went
 * before keeps the item's id, so a food still has its name after its batch has gone.
 */
export function changeWords(transaction, { store }) {
  const batch = store.batches.find((b) => b.batchId === transaction.batchId);
  const item = store.catalogue.findItem(transaction.before?.itemId ?? batch?.itemId);
  const family = item && store.catalogue.findFamily(item.familyId);
  const name = item ? foodName(item, family) : 'Food';
  const type = transaction.transactionType;
  const some = type === 'used' && transaction.amount < (transaction.before?.amount ?? 0); // cooking often leaves some: "Used milk"
  const amount = (n) => (item ? amtText(item.measure, n, family.foodType === MEAL_PREP) : '');
  const time = timeText(transaction.occurredAt);
  return {
    icon: family?.iconName ?? 'list',
    name,
    time,
    undoLabel: `Undo ${some ? 'using' : UNDOING[type]} ${name.toLowerCase()} at ${time}`,
    text: `${some ? 'Used' : MESSAGE[type] ?? transaction.getDescription()} ${name.toLowerCase()}`,
    sub: type === 'add' ? '' : type === 'edit' ? editedText(batch, amount) : amount(transaction.amount),
    locationId: type === 'add' ? batch?.locationId ?? null : null,
  };
}

function editedText(batch, amount) {
  if (!batch) return '';
  const days = batch.daysUntilExpiry();
  return amount(batch.amount) + (days === null ? '' : ' · ' + useByText(days));
}
