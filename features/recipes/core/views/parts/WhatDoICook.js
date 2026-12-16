/* Helper, not on class diagram · the What Do I Cook? screen: a tile for each food you can still use with its days left, the button to the ideas and the heart to Saved */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { FoodCard, FoodTile, cookPicks, placeCard, setPicked } from '../../../../inventory/index.js';

/**
 * WhatDoICook({ onBack, onCook, onSaved }) → { el, update(scene), showPicks() }
 *   update(scene)   draws the tiles (RecipeController's pick scene)
 *   showPicks()     ticks the picked food again: cookPicks, the same set as the kitchen's
 * A food with no tile here can't be picked: its pick is dropped, so every pick that counts can be seen.
 */
export function WhatDoICook({ onBack, onCook, onSaved }) {
  let scene = null;
  let card = null;
  const tiles = h('div', { class: 'pp-cook-grid' });
  const cook = PanPan.PrimaryButton({ onClick: onCook, disabled: true, children: [PanPan.Emoji({ name: 'cooking', size: 28, alt: '' }), h('span', {}, 'What do I cook?')] });
  const saved = h('button', { type: 'button', class: 'pp-icon-button pp-cook-saved', onClick: onSaved });
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'What Do I Cook?' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'What Do I Cook?' }))),
    h('div', { class: 'pp-screen-body' },
      h('section', { class: 'pp-card pp-cook-card' },
        h('div', { class: 'pp-shine-line' }),
        h('div', { class: 'pp-cook-head' },
          h('h2', { class: 'section-heading' }, 'Key ingredients'),
          h('div', { class: 'caption pp-muted' }, 'Red: 1-2 days', h('br'), 'Amber: 3-5 days')),
        h('div', { class: 'pp-cook-tiles pp-scroll-tiles' }, tiles)),
      h('div', { class: 'pp-cook-actions' }, cook, saved)));

  function hideCard() {
    card?.remove();
    card = null;
  }

  function showCard(tile, button) {
    hideCard();
    if (!scene.showCards) return;
    card = FoodCard({ data: tile.card, where: tile.where, showMacros: scene.showMacros });
    el.append(card);
    placeCard(card, button, el);
  }

  function showPicks() {
    for (const spot of tiles.querySelectorAll('[data-tile]')) setPicked(spot, cookPicks.has(spot.dataset.family));
    cook.disabled = !tiles.querySelector('[aria-pressed="true"]');
  }

  function update(next) {
    scene = next;
    hideCard();
    for (const familyId of cookPicks.list()) if (!scene.tiles.some((tile) => tile.familyId === familyId)) cookPicks.remove(familyId);
    const focused = tiles.contains(document.activeElement) ? document.activeElement.closest('[data-tile]')?.dataset.tile : null;
    tiles.replaceChildren(...scene.tiles.map((tile) => h('div', { class: 'pp-cook-food' },
      FoodTile({
        tile, picked: cookPicks.has(tile.familyId), wide: true, className: tile.urgency === 'is-soon' ? 'pp-cook-soon' : '',
        onPick: () => cookPicks.toggle(tile.familyId), onShowCard: showCard, onHideCard: hideCard,
      }),
      h('span', { class: ['caption pp-cook-days', tile.urgency], 'aria-hidden': true }, tile.daysText))));
    if (focused) [...tiles.querySelectorAll('[data-tile]')].find((spot) => spot.dataset.tile === focused)?.querySelector('button').focus();
    saved.setAttribute('aria-label', `Saved recipes, ${scene.saved} saved`);
    saved.replaceChildren(PanPan.Emoji({ name: 'heart', size: 32, alt: '' }));
    if (scene.saved) saved.append(h('span', { class: 'pp-badge pp-cook-count', 'aria-hidden': true }, scene.saved));
    showPicks();
  }

  return { el, update, showPicks };
}
