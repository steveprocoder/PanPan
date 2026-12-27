/* Helper, not on class diagram · a recipe's card with its badge (how many ingredients are short, or a tick) and the cookware you don't own; Recipe ideas and Saved */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';

/** MatchCard({ card, onOpen }) → div.pp-recipe-spot[data-recipe]. card is one of the scene's (recipeCard in core/services/recipe-scenes.js); onOpen(recipeId) */
export function MatchCard({ card, onOpen }) {
  return h('div', { class: 'pp-recipe-spot', 'data-recipe': card.recipeId },
    PanPan.RecipeCard({ name: card.name, ingredients: card.icons, 'aria-label': card.label, onClick: () => onOpen(card.recipeId) }),
    card.unfinished ? null : h('div', { class: ['pp-recipe-badge', card.ready && 'is-ready'], 'aria-hidden': true },
      PanPan.Emoji({ name: card.ready ? 'done' : 'cart', size: 20, alt: '' }), h('span', {}, card.ready ? '' : card.short || '?')),
    card.notes.length ? h('div', { class: 'pp-recipe-notes' }, card.notes.map(({ icon, text }) => h('span', { class: 'pp-chip' }, icon ? PanPan.Emoji({ name: icon, size: 18, alt: '' }) : null, text))) : null,
    card.missing.length ? h('span', { class: 'pp-chip pp-ideas-kit', role: 'img', 'aria-label': card.missingLabel },
      card.missing.map(({ icon }) => PanPan.Emoji({ name: icon, size: 20, alt: '' })), h('span', { class: 'pp-ideas-kit-mark' }, '!')) : null);
}
