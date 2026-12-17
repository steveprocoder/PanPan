/* Helper, not on class diagram · PanPan.PickBar: the foods picked to cook (tap one to unpick it) and the Cook button with the count (port of the prototype's PickBar) */
import { h } from '../../core/dom.js';
import { Emoji } from './Emoji.js';

/**
 * @param {Object} props
 * @param {string} props.label        the group's accessible name
 * @param {{name: string, aria: string, rm: Function}[]} [props.icons]   the picked foods: icon, accessible name, unpick
 * @param {number} props.n            the count on the Cook button
 * @param {string} props.cookAria     the Cook button's accessible name
 * @param {Function} props.onCook
 * @returns {HTMLDivElement} div.pp-pickbar
 */
export function PickBar(props = {}) {
  return h('div', { role: 'group', 'aria-label': props.label, class: 'pp-pickbar' },
    h('div', { class: 'pp-pickbar-icons' }, (props.icons || []).map((icon) =>
      h('button', { type: 'button', class: 'pp-pickbar-icon', 'aria-label': icon.aria, onClick: icon.rm }, Emoji({ name: icon.name, size: 30, alt: '' })))),
    h('button', { type: 'button', class: 'pp-pickbar-cook', 'aria-label': props.cookAria, onClick: props.onCook },
      Emoji({ name: 'cooking', size: 26, alt: '' }), h('span', {}, 'Cook'), h('span', { class: 'pp-badge' }, props.n)));
}
