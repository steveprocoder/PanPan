/* Helper, not on class diagram · app-wide events: emit / on / off, named 'feature:thing-happened' */

const listeners = new Map();
const EVENT_NAME = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/;

function checkName(name) {
  if (!EVENT_NAME.test(name)) {
    throw new Error(`Event names look like 'feature:thing-happened', not '${name}'`);
  }
}

/** Listen for an event. Returns a function that stops listening. */
export function on(name, listener) {
  checkName(name);
  if (!listeners.has(name)) listeners.set(name, new Set());
  listeners.get(name).add(listener);
  return () => off(name, listener);
}

/** Stop listening for an event. */
export function off(name, listener) {
  listeners.get(name)?.delete(listener);
}

/** Tell every listener that something happened. Events carry data, never DOM. */
export function emit(name, detail) {
  checkName(name);
  if (typeof Node !== 'undefined' && detail instanceof Node) {
    throw new Error(`Event '${name}' must not carry DOM`);
  }
  for (const listener of [...(listeners.get(name) ?? [])]) listener(detail);
}

export const bus = { on, off, emit };
