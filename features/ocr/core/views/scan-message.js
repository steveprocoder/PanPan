/* Helper, not on class diagram · the gentle message over the camera feed (camera off, blurry photo, no food found), with an optional way on: add the food by hand */
import { h } from '../../../../core/dom.js';
import { router } from '../../../../core/router.js';

/** Show text in the scan screen el, in place of any message there, and return it. With addByHand it has a button to Add food by hand. */
export function showScanMessage(el, text, { addByHand = false } = {}) {
  clearScanMessage(el);
  const message = h('div', { class: 'pp-scan-message', role: 'alert' },
    h('div', { class: 'pp-warn' }, h('span', { class: 'pp-badge', 'aria-hidden': true }, '!'), h('span', {}, text)),
    addByHand ? h('button', { type: 'button', class: 'pp-pill-button', onClick: () => router.go('foodedit', { mode: 'add', place: 'kitchen' }) }, 'Add food by hand') : null);
  el.querySelector('.pp-scan-feed')?.append(message);
  return message;
}

/** Take the message away (a new try starts). */
export function clearScanMessage(el) {
  el?.querySelector('.pp-scan-message')?.remove();
}
