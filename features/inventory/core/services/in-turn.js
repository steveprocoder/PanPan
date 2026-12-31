/* Helper, not on class diagram · changes that load, alter and save the kitchen run one after another, so two quick taps can't overwrite each other */

let lastChange = Promise.resolve();

export function inTurn(change) {
  const mine = lastChange.then(change);
  lastChange = mine.catch(() => {});
  return mine;
}
