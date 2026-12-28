/* Helper, not on class diagram · Shopping Day: food that ran out, is running low or going out of date, the search for anything else, and the buttons to make the list or scan a receipt */
import { h } from '../../../../core/dom.js';
import { router } from '../../../../core/router.js';
import { PanPan } from '../../../../design-system/components/index.js';
import { FoodTile, foodCards } from '../../../inventory/index.js';

/** The three rows, in order. Run out is the panel's own heading */
const ROWS = [
  { reason: 'ran-out', title: null, empty: 'Nothing has run out yet' },
  { reason: 'running-low', title: 'Running low' },
  { reason: 'going-off', title: 'Going out of date' },
];

/**
 * ShoppingDay({ onRespond }) → { el, update(suggestions, scene) }
 *   onRespond(suggestionId, accepted)   a food was put on the list or taken off it, from its card
 * scene is in ShoppingListController. update() draws the food again; what is typed and the focus stay as they were.
 */
export function ShoppingDay({ onRespond }) {
  let scene = null;

  const tiles = new Map(ROWS.map(({ reason }) => [reason, h('div', { class: 'pp-shop-tiles', 'data-row': reason })]));
  const input = PanPan.TextInput({
    className: 'pp-receipt-input', placeholder: 'Search food to add', 'aria-label': 'Search food to add', autocomplete: 'off', enterkeyhint: 'done',
    onInput: () => drawStrip(),
    onKeydown: (e) => {
      if (e.key === 'Enter') addTop();
      else if (e.key === 'Escape') clearSearch();
    },
  });
  const strip = h('div', { class: 'pp-suggest-row pp-shop-strip', role: 'group' });
  const picks = h('div', { class: 'pp-shop-picks pp-scroll-tiles' },
    PanPan.Panel({
      heading: 'Run out',
      children: h('div', { class: 'pp-shop-rows' }, ROWS.map(({ reason, title }) => [title && h('h3', { class: 'section-heading' }, title), tiles.get(reason)])),
    }),
    h('div', { class: 'pp-shop-search' },
      h('div', { class: 'pp-receipt-searchbox' }, PanPan.Emoji({ name: 'search', size: 24, alt: '' }), input),
      strip));
  const makeLabel = h('span', {});
  const make = PanPan.PrimaryButton({ onClick: () => router.go('list', { make: true }), children: [PanPan.Emoji({ name: 'list', size: 28, alt: '' }), makeLabel] });
  const half = (icon, label, screen) => h('div', { class: 'pp-receipt-action' },
    PanPan.PrimaryButton({ onClick: () => router.go(screen), children: [PanPan.Emoji({ name: icon, size: 24, alt: '' }), h('span', {}, label)] }));

  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Shopping Day' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Shopping Day' }))),
    h('div', { class: 'pp-screen-body' },
      picks,
      h('div', { class: 'pp-shop-buttons' },
        make,
        h('div', { class: 'pp-receipt-actions' }, half('camera', 'Scan receipt', 'scan-receipt'), half('receipt', 'Old receipts', 'receipts')))));

  const cards = foodCards(el);

  /** A tap opens the food's card, which has the button that puts it on the list. With food cards off, it puts it on */
  function tap({ suggestionId, accepted }, tile, button) {
    const respond = () => onRespond(suggestionId, !accepted);
    if (!scene.showCards) {
      respond();
      return;
    }
    const text = accepted ? 'Take off my list' : 'Add to my list';
    cards.tap(tile, () => cards.show(tile, button, {
      where: tile.where, showMacros: scene.showMacros, actions: [{ icon: 'list', text, label: `${text}: ${tile.card.title}`, onClick: respond }],
    }));
  }

  function drawTiles(suggestions) {
    const focused = el.contains(document.activeElement) ? document.activeElement.closest('[data-tile]')?.dataset.tile : null;
    cards.hide();
    for (const { reason, empty } of ROWS) {
      const row = suggestions.filter((suggestion) => suggestion.reason === reason);
      tiles.get(reason).replaceChildren(...row.map((suggestion) => FoodTile({
        tile: scene.tiles[suggestion.suggestionId], picked: suggestion.accepted, wide: true,
        onTap: (tile, button) => tap(suggestion, tile, button),
      })));
      if (!row.length && empty) tiles.get(reason).append(h('span', { class: 'caption pp-muted' }, empty));
    }
    if (focused) el.querySelector(`[data-tile="${focused}"] button`)?.focus();
  }

  /** Under the search: suggestions while something is typed, otherwise the food that was added */
  function drawStrip() {
    const text = input.value.trim();
    strip.setAttribute('aria-label', text ? 'Suggestions' : 'Added to your list');
    strip.replaceChildren(...(text ? suggested(text) : scene.chips.map(chip)));
  }

  function suggested(text) {
    const found = scene.search(text);
    const keepKeyboard = (e) => e.preventDefault(); // keeps the phone's keyboard up until a food is picked
    const button = (icon, label, name, className, add) => h('button', { type: 'button', class: ['pp-suggest', className], 'aria-label': name, onMousedown: keepKeyboard, onClick: () => pick(add) },
      PanPan.Emoji({ name: icon, size: 26, alt: '' }), h('span', {}, label));
    const out = found.map(({ itemId, icon, label }, i) => button(icon, label, 'Add ' + label, i === 0 && 'is-top', () => scene.actions.addFood(itemId)));
    if (!found.some(({ label }) => label.toLowerCase() === text.toLowerCase())) out.push(button('list', text, `Add ${text} without a picture`, 'is-typed', () => scene.actions.addTyped(text)));
    return out;
  }

  const chip = ({ entryId, icon, label }) => h('button', { type: 'button', class: 'pp-suggest pp-shop-added', 'aria-label': 'Remove ' + label, onClick: () => scene.actions.takeOff(entryId) },
    PanPan.Emoji({ name: icon, size: 26, alt: '' }), h('span', {}, label), h('span', { class: 'pp-shop-x', 'aria-hidden': true }, '×'));

  function pick(add) {
    clearSearch();
    return add();
  }
  /** Enter: the best match, or what was typed if nothing matches */
  function addTop() {
    const text = input.value.trim();
    if (!text) return;
    const [top] = scene.search(text);
    pick(() => (top ? scene.actions.addFood(top.itemId) : scene.actions.addTyped(text)));
  }
  function clearSearch() {
    input.value = '';
    drawStrip();
  }

  function update(suggestions, newScene) {
    scene = newScene;
    const { locked } = scene;
    picks.classList.toggle('is-locked', locked);
    picks.toggleAttribute('inert', locked);
    picks.setAttribute('aria-disabled', String(locked));
    drawTiles(suggestions);
    drawStrip();
    makeLabel.textContent = locked ? 'Open my list' : 'Make shopping list';
    make.querySelector('.pp-dot')?.remove();
    if (locked) make.append(h('span', { class: 'pp-dot', 'aria-hidden': true }));
    make.disabled = !locked && !scene.count;
  }

  return { el, update };
}
