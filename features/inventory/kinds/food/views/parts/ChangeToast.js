/* Helper, not on class diagram · the message after a change, with Undo: what was binned, eaten, added or updated (the prototype's message toast) */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** A message stays this long after its change (the prototype's MS.msg) */
export const TOAST_MS = 3200;

/** ChangeToast({ icon, text, sub, undoLabel, onUndo }) → div.pp-toast; KitchenView shows it and takes it away */
export function ChangeToast({ icon, text, sub, undoLabel, onUndo }) {
  return h('div', { class: 'pp-toast pp-change-toast', role: 'status' },
    PanPan.Emoji({ name: icon, size: 32, alt: '' }),
    h('div', { class: 'pp-toast-text' }, h('div', {}, text), sub ? h('div', { class: 'pp-muted' }, sub) : null),
    h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': undoLabel, onClick: onUndo }, 'Undo'));
}
