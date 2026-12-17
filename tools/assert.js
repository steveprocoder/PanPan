/* Helper, not on class diagram · tiny assert helpers for tests: each throws with a short message when the check fails */

export function assert(condition, message = 'expected true') {
  if (!condition) throw new Error(message);
}

export function equal(actual, expected, message = '') {
  if (!Object.is(actual, expected)) {
    throw new Error(`${message ? message + ': ' : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export function deepEqual(actual, expected, message = '') {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${message ? message + ': ' : ''}expected ${b}, got ${a}`);
}

export function throws(fn, message = 'expected an error') {
  try {
    fn();
  } catch {
    return;
  }
  throw new Error(message);
}

/** The async version of throws(): the promise fn returns must reject. */
export async function rejects(fn, message = 'expected an error') {
  try {
    await fn();
  } catch {
    return;
  }
  throw new Error(message);
}
