/* Helper, not on class diagram · the message after a change, with Undo: what was eaten, binned, added or logged (the prototype's message toast). One for every screen */
import { h } from '../../../core/dom.js';
import { PanPan } from '../../../design-system/components/index.js';

/** A message stays this long (the prototype's MS.msg) */
export const MESSAGE_MS = 3200;

/**
 * messageSpot() → { show(host, message, ms), hide(), id } · one message at a time
 *   host      the element it is shown in: the screen, or the phone for a message that stays while screens change
 *   message   { id, icon, text, sub, undoLabel, onUndo }. sub may be empty; undoLabel is the button's accessible name ('Undo: ' and the text)
 *   ms        how long it stays
 *   id        the id of the message that is showing, or null
 */
export function messageSpot() {
  let shown = null;
  const hide = () => {
    clearTimeout(shown?.timer);
    shown?.el.remove();
    shown = null;
  };
  return {
    show(host, { id, icon, text, sub, undoLabel = `Undo: ${text}`, onUndo }, ms = MESSAGE_MS) {
      hide();
      const el = h('div', { class: 'pp-toast pp-change-toast', role: 'status' },
        PanPan.Emoji({ name: icon, size: 32, alt: '' }),
        h('div', { class: 'pp-toast-text' }, h('div', {}, text), sub ? h('div', { class: 'pp-muted' }, sub) : null),
        h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': undoLabel, onClick: () => { hide(); onUndo(); } }, 'Undo'));
      host.append(el);
      shown = { id, el, timer: setTimeout(hide, ms) };
    },
    hide,
    get id() { return shown?.id ?? null; },
  };
}
