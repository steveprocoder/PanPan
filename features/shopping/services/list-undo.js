/* Helper, not on class diagram · which shopping list entry a change in the kitchen added, so undoing the change takes it off again; kept for the session, never saved */

const entries = new Map();

/** remember: that change put this entry on the list. take: the entry's id, once (undefined if the change added none) */
export const listUndo = {
  remember: (transactionId, entryId) => { entries.set(transactionId, entryId); },
  take(transactionId) {
    const entryId = entries.get(transactionId);
    entries.delete(transactionId);
    return entryId;
  },
};
