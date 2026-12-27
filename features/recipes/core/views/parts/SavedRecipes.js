/* Helper, not on class diagram · the Recipes screen (route saved): "Add a recipe", three tabs (everyone's, the ones with a heart, your own) and a card for each recipe, or what to do when there are none */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { AddRecipe } from './AddRecipe.js';
import { MatchCard } from './MatchCard.js';

const TABS = [
  { id: 'everyone', label: 'Everyone', icon: 'share', empty: 'No recipes to show. Check your connection.' },
  { id: 'saved', label: 'Saved', icon: 'heartline', empty: 'Tap the heart on a recipe to keep it here.' },
  { id: 'mine', label: 'Mine', icon: 'list', empty: 'Recipes you write or import show up here.' },
];

/** SavedRecipes({ onBack }) → { el, cards(matches, scene) }. What a tap does is in the scene's actions (RecipeController) */
export function SavedRecipes({ onBack }) {
  let actions = null;
  const chips = TABS.map(({ id, label }) => h('button', { type: 'button', class: 'pp-chip pp-filter pp-saved-tab', 'aria-pressed': false, onClick: () => actions?.openTab(id) }, label));
  const add = AddRecipe({ onWrite: () => actions?.write(), onLink: (text) => actions?.addLink(text) ?? null });
  const list = h('div', { class: 'pp-recipe-list' });
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Recipes' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Recipes' }))),
    h('div', { class: 'pp-screen-body' }, add.el, h('div', { class: 'pp-filter-row', role: 'group', 'aria-label': 'Which recipes' }, chips), list));
  return {
    el,
    cards(matches, scene) {
      actions = scene.actions;
      const tab = TABS.find(({ id }) => id === scene.tab);
      chips.forEach((chip, i) => {
        chip.classList.toggle('is-on', TABS[i] === tab);
        chip.setAttribute('aria-pressed', String(TABS[i] === tab));
      });
      list.replaceChildren(...(matches.length ? matches.map((match) => MatchCard({ card: scene.cards[match.matchId], onOpen: actions.open })) : [
        h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: tab.icon, size: 44, alt: '' }),
          h('span', { class: 'body pp-muted pp-saved-hint' }, tab.empty)),
      ]));
    },
  };
}
