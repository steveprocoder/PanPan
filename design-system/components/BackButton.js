/* Helper, not on class diagram · PanPan.BackButton: the round back button (port of the prototype's BackButton) */
import { h } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';
import { Emoji } from './Emoji.js';

/**
 * @param {Object} props
 * @param {Function} [props.onClick]
 * @param {boolean} [props.pressed]   show it pressed (specimen only)
 * @param {string} [props.className]
 * Any other prop goes on the <button>. Its accessible name is "Back".
 * @returns {HTMLButtonElement} button.pp-back
 */
export function BackButton(props = {}) {
  return h('button', {
    type: 'button',
    'aria-label': 'Back',
    ...omit(props, ['pressed', 'className']),
    class: cx('pp-back pp-press pp-shine', props.pressed && 'is-pressed', props.className),
  }, Emoji({ name: 'back', size: 24, alt: '' }));
}
