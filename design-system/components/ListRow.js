/* Helper, not on class diagram · PanPan.ListRow: a row in a list with its tick box, and an optional tag and stepper (port of the prototype's ListRow) */
import { h, svg } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';
import { Emoji } from './Emoji.js';

/**
 * @param {Object} props
 * @param {string} props.emoji          the icon name (or props.code)
 * @param {*} props.children            the name
 * @param {boolean} [props.checked]     ticked (props.defaultChecked works too)
 * @param {Function} [props.onChange]   the tick box changed
 * @param {number} [props.qty]          with onMore and onLess: a stepper (−, ×qty, +) before the tick box
 * @param {Function} [props.onMore]
 * @param {Function} [props.onLess]
 * @param {string} [props.qtyLabel]     the stepper's accessible name (default "How many")
 * @param {string} [props.tag]          with onTag: a small button after the name (the shopping list's macros)
 * @param {Function} [props.onTag]
 * @param {string} [props.tagLabel]
 * @param {string} [props.className]
 * Any other prop goes on the checkbox <input>.
 * @returns {HTMLLabelElement} label.pp-row
 */
export function ListRow(props = {}) {
  const inputProps = omit(props, ['emoji', 'code', 'children', 'className', 'qty', 'onMore', 'onLess', 'qtyLabel', 'tag', 'onTag', 'tagLabel', 'defaultChecked']);
  if (props.defaultChecked && inputProps.checked === undefined) inputProps.checked = true;
  const tap = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); if (fn) fn(); };
  // Optional quantity: pass qty with onMore and onLess to show a stepper before the tick box
  const step = props.qty != null ? h('span', { class: 'pp-qty', role: 'group', 'aria-label': props.qtyLabel || 'How many' },
    h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': 'One fewer', disabled: props.qty <= 1, onClick: tap(props.onLess) }, '−'),
    h('span', { class: 'pp-step-val body', 'aria-live': 'polite' }, '×' + props.qty),
    h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': 'One more', onClick: tap(props.onMore) }, '+')) : null;
  // Optional tag: pass tag (short text) with onTag to show a small button after the name
  const tag = props.tag != null ? h('button', { type: 'button', class: 'pp-row-tag', 'aria-label': props.tagLabel || props.tag, onClick: tap(props.onTag) }, props.tag) : null;
  // The checkbox comes first: a label activates its FIRST control, so with the stepper's buttons ahead of it a tap pressed "−" instead of ticking
  return h('label', { class: cx('pp-row', props.className) },
    h('input', { type: 'checkbox', ...inputProps }),
    Emoji({ name: props.emoji, code: props.code, size: 32, alt: '' }),
    h('span', { class: 'pp-row-name pp-fit body' }, props.children),
    tag,
    step,
    h('span', { class: 'pp-check', 'aria-hidden': true },
      svg('svg', { viewBox: '0 0 18 18', fill: 'none' },
        svg('path', { d: 'M3 9.8 7.2 14 15.2 4.2', stroke: 'var(--brownie)', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))));
}
