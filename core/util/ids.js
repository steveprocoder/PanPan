/* Helper, not on class diagram · new string ids for records made while the app runs ('batch-lx2k9a1') */

let counter = 0;

/** A new id that starts with prefix, e.g. newId('batch'). Seed rows use fixed ids ('batch-001') instead. */
export function newId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}`;
}
