/* Helper, not on class diagram · the second card on the Recipe page: a row for each ingredient (how much, where it is, a box to tick when it is prepared), the list bubble, and what to do next */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { FoodCard, FoodTile, placeCard } from '../../../../inventory/index.js';

/**
 * RecipeIngredients({ frame, onList, onCook, onAddMissing, onScan }) → { el, rows(items, scene), actions(scene), hideCard() }
 *   frame   the screen element the food card is placed in
 * The ticks are screen state only: they go when the page closes (the prototype's prep).
 */
export function RecipeIngredients({ frame, onList, onCook, onAddMissing, onScan }) {
  const prepared = new Set();
  let scene = null;
  let card = null;
  let bubble = null;
  let buttons = null;
  const head = h('div', { class: 'pp-ing-head' }, h('h2', { class: 'section-heading' }, 'Ingredients'));
  const list = h('ul', { class: 'pp-ing-list' });
  const foot = h('div', { class: 'pp-ing-actions' });
  const el = h('section', { class: 'pp-card pp-ing-card' }, h('div', { class: 'pp-shine-line' }), head, list, foot);

  function hideCard() {
    card?.remove();
    card = null;
  }

  function showCard(tile, button) {
    hideCard();
    if (!tile.card || !scene.showCards) return;
    card = FoodCard({ data: tile.card, where: tile.where, showMacros: scene.showMacros });
    frame.append(card);
    placeCard(card, button, frame);
  }

  function row({ ingredientId }) {
    const { label, amount, where, tone, soon, missing, onList: listed, tile } = scene.rows[ingredientId];
    const spot = FoodTile({ tile, wide: true, className: 'pp-exp-tile', iconSize: 26, onPick: () => {}, onShowCard: showCard, onHideCard: hideCard });
    spot.querySelector('button').removeAttribute('aria-pressed'); // this tile only shows its card; it isn't picked
    return h('li', { class: 'pp-ing-row', 'data-ingredient': ingredientId }, spot,
      h('div', { class: 'pp-ing-text' },
        h('div', { class: 'pp-ing-name' }, h('span', { class: 'body pp-ellipsis' }, label), soon && !missing ? h('span', { class: 'caption pp-ing-soon' }, 'use soon') : null),
        h('div', { class: 'caption pp-ellipsis' }, h('span', { class: 'pp-ing-amount' }, amount), h('span', { class: ['pp-ing-where', tone] }, `${amount ? ' · ' : ''}${where}`))),
      missing
        ? h('span', { class: 'pp-chip pp-ing-need' }, PanPan.Emoji({ name: 'cart', size: 18, alt: '' }), listed ? 'On list' : 'Need')
        : tickBox(ingredientId, label));
  }

  function tickBox(ingredientId, label) {
    const box = h('button', { type: 'button', role: 'checkbox', class: 'pp-ing-tick', 'aria-label': `${label} prepared`, onClick: () => {
      if (!prepared.delete(ingredientId)) prepared.add(ingredientId);
      draw();
    } });
    const draw = () => {
      box.setAttribute('aria-checked', String(prepared.has(ingredientId)));
      box.replaceChildren(...(prepared.has(ingredientId) ? [PanPan.Emoji({ name: 'done', size: 22, alt: '' })] : []));
    };
    draw();
    return box;
  }

  function rows(items, next) {
    scene = next;
    hideCard();
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const at = focused && { id: focused.closest('[data-ingredient]').dataset.ingredient, tick: focused.getAttribute('role') === 'checkbox' };
    list.replaceChildren(...items.map(row));
    if (at) [...list.children].find((li) => li.dataset.ingredient === at.id)?.querySelector(at.tick ? '[role="checkbox"]' : 'button')?.focus();
    showBubble(scene.leftToBuy);
  }

  /** The bubble that opens the shopping list, while there is one (as Home's) */
  function showBubble(left) {
    if (left === null) {
      bubble?.remove();
      bubble = null;
      return;
    }
    if (!bubble) {
      bubble = h('button', { type: 'button', class: 'pp-list-bubble pp-list-bubble-flip pp-ing-bubble', onClick: onList },
        PanPan.Emoji({ name: 'list', size: 28, alt: '' }), h('span', { class: 'pp-dot', 'aria-hidden': true }));
      head.append(bubble);
    }
    bubble.setAttribute('aria-label', `Shopping list in progress, ${left} left to buy`);
  }

  const button = (icon, size, label, onClick, className) => PanPan.PrimaryButton({ onClick, className, children: [PanPan.Emoji({ name: icon, size, alt: '' }), h('span', {}, label)] });

  /** With everything: cook. Otherwise add what is missing, cook anyway, or scan the receipt. The buttons stay the same ones while the answer does */
  function actions(next) {
    scene = next;
    const all = scene.match.isFullyAvailable();
    if (buttons?.all !== all) {
      if (all) {
        buttons = { all };
        foot.replaceChildren(button('cooking', 26, 'Got it all', onCook));
      } else {
        buttons = { all, add: button('cart', 24, 'Add missing', onAddMissing, 'pp-ing-half') };
        foot.replaceChildren(
          h('div', { class: 'pp-receipt-actions' },
            h('div', { class: 'pp-receipt-action' }, buttons.add),
            h('div', { class: 'pp-receipt-action' }, button('cooking', 24, 'Cook anyway', onCook, 'pp-ing-half'))),
          h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': 'Scan a receipt for the missing food', onClick: onScan },
            PanPan.Emoji({ name: 'receipt', size: 22, alt: '' }), h('span', {}, 'Scan receipt')));
      }
    }
    if (all) return;
    buttons.add.disabled = scene.allListed || !scene.match.getShortfalls().length;
    buttons.add.querySelector('span').textContent = scene.allListed ? 'On the list' : 'Add missing';
  }

  return { el, rows, actions, hideCard };
}
