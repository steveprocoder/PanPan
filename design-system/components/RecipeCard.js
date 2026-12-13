/* Helper, not on class diagram · PanPan.RecipeCard: a recipe idea card with its name and key ingredients (port of the prototype's RecipeCard) */
import { h } from '../../core/dom.js';
import { cx, omit } from './behaviours.js';
import { Emoji } from './Emoji.js';

/**
 * @param {Object} props
 * @param {string} props.name               the recipe's name
 * @param {string[]} [props.ingredients]    icon names of its key ingredients
 * @param {boolean} [props.pressed]         show it pressed (specimen only)
 * @param {Function} [props.onClick]
 * @param {string} [props.className]
 * Any other prop goes on the <button>.
 * @returns {HTMLButtonElement} button.pp-recipe
 */
export function RecipeCard(props = {}) {
  return h('button', {
    type: 'button',
    ...omit(props, ['name', 'ingredients', 'pressed', 'className']),
    class: cx('pp-panel pp-press pp-shine pp-recipe', props.pressed && 'is-pressed', props.className),
  },
  h('span', { class: 'pp-recipe-name pp-fit section-heading' }, props.name),
  h('span', { class: 'pp-recipe-emojis' }, (props.ingredients || []).map((name) => Emoji({ name, size: 24 }))));
}
