/* Helper, not on class diagram · a row with − and +: "How much" on My Macros and Meal done, the goals in Settings (the design's pp-step-row) */
import { h } from '../../../../core/dom.js';

/**
 * StepRow({ label, name, text, less, more, keys }) → div.pp-step-row
 *   label       what it says, or null for a row with no words (Meal done)
 *   name        the group's accessible name, if it isn't the label
 *   text        the value between the buttons
 *   less, more  { label, off, onClick }: the button's accessible name, whether it is off, and what it does
 *   key         names the buttons for keepFocus()
 */
export function StepRow({ label = null, name = label, text, less, more, key }) {
  const button = (sign, side, { label: says, off = false, onClick }) => h('button', {
    type: 'button', class: 'pp-step-btn', 'aria-label': says, disabled: off, 'data-key': key && `${key}-${side}`, onClick,
  }, sign);
  return h('div', { class: 'pp-step-row', role: 'group', 'aria-label': name },
    label ? h('span', { class: 'pp-step-label body' }, label) : null,
    button('−', 'less', less), h('span', { class: 'pp-step-val body', 'aria-live': 'polite' }, text), button('+', 'more', more));
}
