/* Helper, not on class diagram · the What Do I Cook? screen: a tile for each food you can still use with its days left, the button to the ideas and "Browse recipes". With nothing to cook with, the way to My Kitchen */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { FoodCard, FoodTile, cookPicks, placeCard, setPicked } from '../../../../inventory/index.js';

/**
 * WhatDoICook({ onBack, onCook, onBrowse, onKitchen }) → { el, update(scene), showPicks() }
 *   update(scene)   draws the tiles (RecipeController's pick scene)
 *   showPicks()     ticks the picked food again: cookPicks, the same set as the kitchen's
 * A food with no tile here can't be picked: its pick is dropped, so every pick that counts can be seen.
 */
export function WhatDoICook({ onBack, onCook, onBrowse, onKitchen }) {
  let scene = null;
  let card = null;
  const tiles = h('div', { class: 'pp-cook-grid' });
  const guide = [
    h('div', { class: 'caption' }, 'Tap the ingredients you want to cook with, then “What do I cook?”'),
    h('div', { class: 'caption pp-muted' }, 'Days left: red is 0 to 2, amber is 3 to 5')];
  const empty = h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: 'kitchen', size: 44, alt: '' }),
    h('span', { class: 'body pp-muted pp-saved-hint' }, 'You have no ingredients to cook with. Add food in My Kitchen to get started.'),
    h('button', { type: 'button', class: 'pp-pill-button', onClick: onKitchen }, 'Open My Kitchen'));
  const cook = PanPan.PrimaryButton({ onClick: onCook, disabled: true, children: [PanPan.Emoji({ name: 'cooking', size: 28, alt: '' }), h('span', {}, 'What do I cook?')] });
  const browse = h('button', { type: 'button', class: 'pp-pill-button', onClick: onBrowse }, PanPan.Emoji({ name: 'search', size: 24, alt: '' }), 'Browse recipes');
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'What Do I Cook?' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'What Do I Cook?' }))),
    h('div', { class: 'pp-screen-body' },
      h('section', { class: 'pp-card pp-cook-card' },
        h('div', { class: 'pp-shine-line' }),
        h('div', { class: 'pp-cook-head' },
          h('h2', { class: 'section-heading' }, 'My ingredients'), guide),
        h('div', { class: 'pp-cook-tiles pp-scroll-tiles' }, empty, tiles)),
      h('div', { class: 'pp-cook-actions' }, cook), browse));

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
    empty.hidden = scene.tiles.length > 0;
    for (const line of guide) line.hidden = !scene.tiles.length;
    if (focused) [...tiles.querySelectorAll('[data-tile]')].find((spot) => spot.dataset.tile === focused)?.querySelector('button').focus();
    showPicks();
  }

  return { el, update, showPicks };
}
