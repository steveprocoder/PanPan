/* Helper, not on class diagram · what to say about a request that failed, and whether trying again can help */

/** Statuses whose own message explains it, and that the same request would get again: nothing to work with, and the limit is reached */
const FINAL = [422, 429];

/**
 * errorText(error, failed) → { text, canRetry }
 *   error    what was thrown: an ApiError (core/data/api.js), or anything else
 *   failed   the words for everything that may work the next time: no connection, a busy server, an answer that can't be used
 */
export function errorText(error, failed) {
  if (FINAL.includes(error?.status) && error.message) return { text: error.message, canRetry: false };
  return { text: failed, canRetry: true };
}
