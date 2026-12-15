/* Helper, not on class diagram · the food card: what a food is, how much there is, when to use it by, where it is kept and its macros; shown beside the food (exported from features/inventory/index.js for other features) */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** The card's width, the gap between it and the food, and how close it may come to the screen's edges, in px (as the prototype) */
const CARD_W = 156;
const GAP = 8;
const EDGE = 6;

/**
 * FoodCard({ data, where, showMacros }) → div.pp-food-card
 *   data         from kinds/food/services/food-card-data.js (InventoryController puts one on every tile)
 *   where        the place it is kept, as text
 *   showMacros   false hides the macros (macro tracking is off)
 */
export function FoodCard({ data, where, showMacros = true }) {
  const rows = [['Use by', data.expiry], ['Kept in', where]];
  if (showMacros && data.portion) rows.push(['Portion', data.portion], ...data.macros.map((macro) => [macro.label, macro.value]));
  rows.push(...data.extras.map((extra) => [extra.label, extra.value]));
  const urgency = data.days === null ? '' : data.days <= 2 ? 'is-urgent' : data.days <= 5 ? 'is-soon' : '';
  return h('div', { class: 'pp-food-card', role: 'tooltip', 'data-pp-popup': 'true', 'aria-label': data.title },
    h('div', { class: 'pp-food-card-head' },
      PanPan.Emoji({ name: data.icon, size: 26, alt: '' }),
      h('div', { class: 'pp-food-card-names' },
        h('div', { class: 'pp-food-card-title pp-fit' }, data.title),
        h('div', { class: 'pp-food-card-type' }, `${data.type} · ${data.qty}`))),
    h('div', { class: 'pp-food-card-rows' }, rows.map(([label, value]) => [h('span', { class: 'pp-muted' }, label), h('span', {}, value)])),
    h('div', { class: ['pp-food-card-bar', urgency], 'aria-hidden': true }, h('span', { style: { width: data.barPct + '%' } })));
}

/**
 * Put a card that is already in frame (the screen's element) beside the food: to its right if it fits, otherwise to its left,
 * level with its middle and inside the screen.
 */
export function placeCard(card, food, frame) {
  const box = frame.getBoundingClientRect();
  const scale = box.width / frame.offsetWidth || 1;
  const at = food.getBoundingClientRect();
  const left = (at.left - box.left) / scale;
  const right = (at.right - box.left) / scale;
  const middle = ((at.top + at.bottom) / 2 - box.top) / scale;
  const x = right + GAP + CARD_W <= frame.offsetWidth - EDGE ? right + GAP : Math.max(EDGE, left - GAP - CARD_W);
  const half = card.offsetHeight / 2;
  const y = Math.max(half + EDGE, Math.min(frame.offsetHeight - half - EDGE, middle));
  card.style.left = Math.round(x) + 'px';
  card.style.top = Math.round(y - half) + 'px';
}
