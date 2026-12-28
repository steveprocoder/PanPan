/* Helper, not on class diagram · the food card: what a food is, how much there is, when to use it by, where it is kept and its macros; shown beside the food (exported from features/inventory/index.js for other features) */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** The gap between the card and the food, and how close it may come to the screen's edges, in px (as the prototype) */
const GAP = 8;
const EDGE = 6;

/**
 * FoodCard({ data, where, showMacros, actions, onClose }) → div.pp-food-card
 *   data         from kinds/food/services/food-card-data.js (InventoryController puts one on every tile)
 *   where        the place it is kept, as text
 *   showMacros   false hides the macros (macro tracking is off)
 *   actions      [{ icon, text, label, onClick }] buttons under the details, the first one full width; none, and the card only tells
 *   onClose()    a card with buttons was closed: its ✕, a tap outside it, or Escape
 */
export function FoodCard({ data, where, showMacros = true, actions = [], onClose }) {
  const rows = [['Use by', data.expiry], ['Kept in', where]];
  if (showMacros && data.portion) rows.push(['Portion', data.portion], ...data.macros.map((macro) => [macro.label, macro.value]));
  rows.push(...data.extras.map((extra) => [extra.label, extra.value]));
  const urgency = data.days === null ? '' : data.days <= 2 ? 'is-urgent' : data.days <= 5 ? 'is-soon' : '';
  const acts = actions.length > 0;
  return h('div', {
    class: ['pp-food-card', acts && 'has-actions'], role: acts ? 'dialog' : 'tooltip', 'data-pp-popup': 'true', 'aria-label': data.title,
    ...(acts && { tabindex: -1, onKeydown: (e) => { if (e.key === 'Escape') onClose(); } }),
  },
    h('div', { class: 'pp-food-card-head' },
      PanPan.Emoji({ name: data.icon, size: 26, alt: '' }),
      h('div', { class: 'pp-food-card-names' },
        h('div', { class: 'pp-food-card-title pp-fit' }, data.title),
        h('div', { class: 'pp-food-card-type' }, `${data.type} · ${data.qty}`)),
      acts ? h('button', { type: 'button', class: 'pp-icon-button', 'data-pp-dismiss': 'true', 'aria-label': 'Close', onClick: onClose }, '✕') : null),
    h('div', { class: 'pp-food-card-rows' }, rows.map(([label, value]) => [h('span', { class: 'pp-muted' }, label), h('span', {}, value)])),
    h('div', { class: ['pp-food-card-bar', urgency], 'aria-hidden': true }, h('span', { style: { width: data.barPct + '%' } })),
    acts ? h('div', { class: 'pp-food-card-actions' }, actions.map(({ icon, text, label, onClick }) =>
      h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': label, onClick }, PanPan.Emoji({ name: icon, size: 24, alt: '' }), h('span', {}, text)))) : null);
}

/**
 * Put a card that is already in frame (the screen's element) beside the food: to its right if it fits, otherwise to its left,
 * level with its middle and inside the screen. With no room at either side it goes under the food, or over it, so the food can still be tapped.
 */
export function placeCard(card, food, frame) {
  const box = frame.getBoundingClientRect();
  const scale = box.width / frame.offsetWidth || 1;
  const at = food.getBoundingClientRect();
  const left = (at.left - box.left) / scale;
  const right = (at.right - box.left) / scale;
  const top = (at.top - box.top) / scale;
  const bottom = (at.bottom - box.top) / scale;
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const inside = (n, size, room) => Math.max(EDGE, Math.min(room - size - EDGE, n));
  let x = right + GAP;
  let y = (top + bottom - height) / 2;
  if (x + width > frame.offsetWidth - EDGE) x = left - GAP - width;
  if (x < EDGE) {
    x = (left + right - width) / 2;
    y = bottom + GAP + height <= frame.offsetHeight - EDGE ? bottom + GAP : top - GAP - height;
  }
  card.style.left = Math.round(inside(x, width, frame.offsetWidth)) + 'px';
  card.style.top = Math.round(inside(y, height, frame.offsetHeight)) + 'px';
}
