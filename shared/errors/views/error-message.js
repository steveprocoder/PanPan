/* Helper, not on class diagram · the gentle message about something that failed, with "Try again" under it when that can help */
import { h } from '../../../core/dom.js';

/**
 * showError(place, { text, onRetry }) draws the message in place, instead of any message there, and returns it.
 * place is an element that is always on the screen with role="status", so a screen reader says the message when it comes.
 * With onRetry there is a "Try again" button, which gets the focus. A tap takes the message away and calls onRetry once.
 */
export function showError(place, { text, onRetry = null }) {
  const retry = onRetry && h('button', { type: 'button', class: 'pp-pill-button', onClick: () => {
    if (!message.isConnected) return; // a second tap
    clearError(place);
    onRetry();
  } }, 'Try again');
  const message = h('div', { class: 'pp-recipe-empty' }, h('div', { class: 'pp-warn' }, text), retry);
  place.replaceChildren(message);
  retry?.focus();
  return message;
}

/** Take the message away: a new try starts. */
export function clearError(place) {
  place.replaceChildren();
}
