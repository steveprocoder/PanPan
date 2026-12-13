/* Helper, not on class diagram · PanPan.EmojiTile: a food tile with its icon, name bubble, tick, going-off badge and count (port of the prototype's EmojiTile) */
import { h } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';
import { Emoji } from './Emoji.js';
import { NameLabel } from './NameLabel.js';

/**
 * @param {Object} props
 * @param {string} props.name           the icon name
 * @param {string} [props.code]         or an icon code
 * @param {string} [props.label]        the food's name (defaults to name); shown when selected, and in the accessible name
 * @param {'default'|'selected'|'going-off'|'dragging'} [props.state]
 * @param {boolean} [props.goingOff]    the same as state 'going-off'
 * @param {number} [props.count]        more than 1 shows ×count
 * @param {number} [props.size=36]      the icon size
 * @param {boolean} [props.dropping]    the drop-in-bin animation
 * @param {string} [props.className]
 * Any other prop goes on the <button>: onClick, onPointerDown, style ...
 * @returns {HTMLButtonElement} button.pp-tile
 */
export function EmojiTile(props = {}) {
  const label = props.label || props.name;
  const state = props.state || 'default';
  const selected = state === 'selected';
  const off = state === 'going-off' || props.goingOff;
  const count = props.count > 1 ? props.count : 0;
  return h('button', {
    type: 'button',
    'aria-pressed': selected,
    'aria-label': label + (count ? ', ' + count + ' of them' : '') + (off ? ', going off' : ''),
    ...omit(props, ['name', 'code', 'label', 'state', 'goingOff', 'size', 'dropping', 'className', 'count']),
    class: cx('pp-tile', selected && 'is-selected', off && 'is-going-off', state === 'dragging' && 'is-dragging', props.dropping && 'is-dropping', props.className),
  },
  Emoji({ name: props.name, code: props.code, size: props.size || 36, alt: '' }),
  selected ? h('span', { class: 'pp-tile-label' }, NameLabel({ children: label })) : null,
  selected ? Emoji({ name: 'done', size: 20, alt: '', className: 'pp-tile-check' }) : null,
  off ? h('span', { class: 'pp-tile-warning caption', 'aria-hidden': true }, '!') : null,
  count ? h('span', { class: 'pp-tile-count caption', 'aria-hidden': true }, '×' + count) : null);
}
