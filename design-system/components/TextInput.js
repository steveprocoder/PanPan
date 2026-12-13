/* Helper, not on class diagram · PanPan.TextInput: the pill text field (port of the prototype's TextInput) */
import { h } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';

/**
 * @param {Object} props
 * @param {string} [props.placeholder]
 * @param {string} [props.value]        the starting text (props.defaultValue works too)
 * @param {boolean} [props.focused]     show the focus look (specimen only)
 * @param {Function} [props.onInput]
 * @param {string} [props.className]
 * Any other prop goes on the <input>.
 * @returns {HTMLInputElement} input.pp-input
 */
export function TextInput(props = {}) {
  const rest = omit(props, ['focused', 'className', 'defaultValue']);
  if (props.defaultValue != null && rest.value === undefined) rest.value = props.defaultValue;
  return h('input', {
    type: 'text',
    ...rest,
    class: cx('pp-input body', props.focused && 'is-focus', props.className),
  });
}
