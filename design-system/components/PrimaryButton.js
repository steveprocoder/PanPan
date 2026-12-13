/* Helper, not on class diagram · PanPan.PrimaryButton: the pill button with the sticker shadow (port of the prototype's PrimaryButton) */
import { h } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';

/**
 * @param {Object} props
 * @param {*} props.children          the label: text, nodes (an Emoji and a span) or an array
 * @param {boolean} [props.pressed]   show it pressed (specimen only; real presses come from :active)
 * @param {string} [props.className]
 * Any other prop goes on the <button>: onClick, disabled, aria-label, style ...
 * @returns {HTMLButtonElement} button.pp-button
 */
export function PrimaryButton(props = {}) {
  return h('button', {
    type: 'button',
    ...omit(props, ['pressed', 'className', 'children']),
    class: cx('pp-button pp-press pp-shine pp-fit button-label', props.pressed && 'is-pressed', props.className),
  }, props.children);
}
