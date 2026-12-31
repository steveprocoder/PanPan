/* Helper, not on class diagram · a row with − and +: "How much" on My Macros and Meal done, the goals in Settings (the design's pp-step-row) */
import { h } from '../../../../core/dom.js';

/**
 * StepRow({ label, name, quiet, text, less, more, key }) → div.pp-step-row
 *   label       what it says
 *   name        the group's accessible name, if it isn't the label
 *   quiet       the label is a small note, not a name (Meal done)
 *   text        the value between the buttons
 *   less, more  { label, off, onClick }: the button's accessible name, whether it is off, and what it does
 *   key         names the buttons for keepFocus()
 */
export function StepRow({ label, name = label, quiet = false, text, less, more, key }) {
  const button = (sign, side, { label: says, off = false, onClick }) => h('button', {
    type: 'button', class: 'pp-step-btn', 'aria-label': says, disabled: off, 'data-key': key && `${key}-${side}`, onClick,
  }, sign);
  return h('div', { class: 'pp-step-row', role: 'group', 'aria-label': name },
    h('span', { class: ['pp-step-label', quiet ? 'caption pp-muted' : 'body'] }, label),
    button('−', 'less', less), h('span', { class: 'pp-step-val body', 'aria-live': 'polite' }, text), button('+', 'more', more));
}
