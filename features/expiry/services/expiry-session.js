/* Helper, not on class diagram · what every ExpiryController shares for the session: the food the user chose to keep, and the alerts made so far; never saved */

let last = Promise.resolve();

/**
 *   kept       the ids of the batches to leave out (the prototype's kept)
 *   alerts     the ExpiryAlerts made so far, oldest first
 *   inTurn     runs one check after another, so Home and Use soon opening together can't send the same alert twice
 *   reset()    as if the app had just started (tests; Reset demo reloads the page)
 */
export const expirySession = {
  kept: new Set(),
  alerts: [],
  inTurn(work) {
    const mine = last.then(work);
    last = mine.catch(() => {});
    return mine;
  },
  reset() {
    this.kept.clear();
    this.alerts.length = 0;
  },
};
