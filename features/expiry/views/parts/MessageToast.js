/* Helper, not on class diagram · the message after using up or binning food on Use soon, with Undo (the prototype's message toast) */
import { h } from '../../../../core/dom.js';
import { PanPan } from '../../../../design-system/components/index.js';

/** A message stays this long (the prototype's MS.msg) */
export const MESSAGE_MS = 3200;

/** MessageToast({ icon, text, sub, onUndo }) → div.pp-toast, the same as the kitchen's; ExpiryAlertView shows it and takes it away */
export function MessageToast({ icon, text, sub, onUndo }) {
  return h('div', { class: 'pp-toast pp-change-toast', role: 'status' },
    PanPan.Emoji({ name: icon, size: 32, alt: '' }),
    h('div', { class: 'pp-toast-text' }, h('div', {}, text), h('div', { class: 'pp-muted' }, sub)),
    h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': `Undo: ${text}`, onClick: onUndo }, 'Undo'));
}
