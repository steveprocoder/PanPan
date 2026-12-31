/* Helper, not on class diagram · the Recipes screen (route saved): "Add a recipe", three tabs (everyone's, the ones with a heart, your own), the bar that leaves only what you have everything for, and a card for each recipe, or what to do when there are none */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { AddRecipe } from './AddRecipe.js';
import { MatchCard } from './MatchCard.js';

const TABS = [
  { id: 'everyone', label: 'Everyone', icon: 'share', empty: 'No recipes to show. Check your connection.' },
  { id: 'saved', label: 'Saved', icon: 'heartline', empty: 'Tap the heart on a recipe to keep it here.' },
  { id: 'mine', label: 'Mine', icon: 'list', empty: 'Recipes you write or import show up here.' },
];
const CLOSEST = 'Nothing you have everything for. These are closest.';

/**
 * SavedRecipes({ onBack }) → { el, cards(matches, scene) }. What a tap does is in the scene's actions (RecipeController).
 * "What have I got ingredients for?" is pressed while scene.onlyReady; scene.closest adds the line saying that none has everything
 */
export function SavedRecipes({ onBack }) {
  let actions = null;
  const chips = TABS.map(({ id, label }) => h('button', { type: 'button', class: 'pp-chip pp-filter pp-saved-tab', 'aria-pressed': false, onClick: () => actions?.openTab(id) }, label));
  const add = AddRecipe({ onWrite: () => actions?.write(), onLink: (text) => actions?.addLink(text) ?? null });
  const ready = h('button', { type: 'button', class: 'pp-pill-button pp-ready-bar', 'aria-pressed': false, onClick: () => actions?.toggleReady() },
    PanPan.Emoji({ name: 'fridge', size: 24, alt: '' }), 'What have I got ingredients for?');
  const note = h('div', { class: 'caption pp-muted pp-ideas-note', role: 'status' });
  const list = h('div', { class: 'pp-recipe-list' });
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Recipes' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Recipes' }))),
    h('div', { class: 'pp-screen-body' }, add.el, h('div', { class: 'pp-filter-row', role: 'group', 'aria-label': 'Which recipes' }, chips), ready, note, list));
  return {
    el,
    cards(matches, scene) {
      actions = scene.actions;
      const tab = TABS.find(({ id }) => id === scene.tab);
      chips.forEach((chip, i) => {
        chip.classList.toggle('is-on', TABS[i] === tab);
        chip.setAttribute('aria-pressed', String(TABS[i] === tab));
      });
      ready.setAttribute('aria-pressed', String(Boolean(scene.onlyReady)));
      note.textContent = scene.closest ? CLOSEST : '';
      list.replaceChildren(...(matches.length ? matches.map((match) => MatchCard({ card: scene.cards[match.matchId], onOpen: actions.open })) : [
        h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: tab.icon, size: 44, alt: '' }),
          h('span', { class: 'body pp-muted pp-saved-hint' }, tab.empty)),
      ]));
    },
  };
}
