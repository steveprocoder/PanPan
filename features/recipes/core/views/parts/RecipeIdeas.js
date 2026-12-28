/* Helper, not on class diagram · the Recipe ideas screen ("Try these"): the time chips, and the best few recipes or the closest ones */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { MatchCard } from './MatchCard.js';

/** The time chips, in minutes. The prototype's meal and diet chips need a meal type and diet tags on Recipe (not on V4) */
const LIMITS = [15, 30];

/**
 * RecipeIdeas({ onBack, onOpen }) → { el, filters(filter, scene), cards(matches, scene, { closest }) }
 *   filters   the chips; the one that is on turns off again when tapped
 *   cards     a card per match; closest adds the line saying that nothing is ready to cook. Nothing left: "Clear filters"
 */
export function RecipeIdeas({ onBack, onOpen }) {
  let actions = null;
  let limit = null;
  const chips = LIMITS.map((minutes) => h('button', { type: 'button', class: 'pp-chip pp-filter', 'data-minutes': minutes, 'aria-pressed': false,
    onClick: () => actions?.limitTime(limit === minutes ? null : minutes) }, `≤ ${minutes} min`));
  const row = h('div', { class: 'pp-filter-row', role: 'group', 'aria-label': 'Filters' }, chips);
  const note = h('div', { class: 'caption pp-muted pp-ideas-note', role: 'status' });
  const list = h('div', { class: 'pp-recipe-list' });
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Recipe ideas' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Try these' }))),
    h('div', { class: 'pp-screen-body' }, row, note, list));

  function filters(filter, scene) {
    actions = scene.actions;
    limit = filter.maxPreparationMinutes;
    for (const chip of chips) {
      const on = Number(chip.dataset.minutes) === limit;
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-pressed', String(on));
    }
  }

  function cards(matches, scene, { closest = false } = {}) {
    const lines = [scene.onlySaved && 'Showing your saved recipes', closest && 'You’re missing something for each of these. The closest is first.'].filter(Boolean);
    note.replaceChildren(...lines.map((line) => h('div', {}, line)));
    list.replaceChildren(...matches.map((match) => MatchCard({ card: scene.cards[match.matchId], onOpen })));
    if (matches.length) return;
    list.append(h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: 'cooking', size: 44, alt: '' }),
      limit ? h('button', { type: 'button', class: 'pp-pill-button', onClick: () => actions?.clearFilters() }, 'Clear filters') : null));
  }

  return { el, filters, cards };
}
