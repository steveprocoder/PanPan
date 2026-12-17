/* Helper, not on class diagram · the Saved recipes screen: a card for each recipe with its heart on, newest first, or how to keep one */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { MatchCard } from './MatchCard.js';

/** SavedRecipes({ onBack, onOpen }) → { el, cards(matches, scene) } */
export function SavedRecipes({ onBack, onOpen }) {
  const list = h('div', { class: 'pp-recipe-list' });
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Saved recipes' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Saved' }))),
    h('div', { class: 'pp-screen-body' }, list));
  return {
    el,
    cards(matches, scene) {
      list.replaceChildren(...(matches.length ? matches.map((match) => MatchCard({ card: scene.cards[match.matchId], onOpen })) : [
        h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: 'heartline', size: 44, alt: '' }),
          h('span', { class: 'body pp-muted pp-saved-hint' }, 'Tap the heart on a recipe to keep it here.')),
      ]));
    },
  };
}
