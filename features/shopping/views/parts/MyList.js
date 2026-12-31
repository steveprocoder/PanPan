/* Helper, not on class diagram · My List: what to buy, in groups, each with its tick and packs, how many are in the basket, deleting the list, and Scan my receipt */
import { h } from '../../../../core/dom.js';
import { router } from '../../../../core/router.js';
import { PanPan } from '../../../../design-system/components/index.js';

/**
 * MyList({ onTick, onScan }) → { el, show(scene), groups(groups), progress(bought, total), empty() }
 *   onTick(entryId, bought)   a row was ticked or unticked
 *   onScan()                  Scan my receipt
 * scene is in ShoppingListController. Drawing the rows again keeps the scroll and the focus.
 */
export function MyList({ onTick, onScan }) {
  let scene = null;
  let confirm = null;

  const count = h('span', { class: 'caption pp-muted', 'aria-live': 'polite' });
  const bin = h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': 'Delete this list', hidden: true, onClick: openConfirm }, PanPan.Emoji({ name: 'bin', size: 22, alt: '' }));
  const rows = h('div', { class: 'pp-list-rows' });
  const card = h('section', { class: 'pp-card pp-list-card' },
    h('div', { class: 'pp-shine-line' }),
    h('div', { class: 'pp-list-head' }, h('h2', { class: 'section-heading' }, 'To buy'), h('span', { class: 'pp-list-count' }, count, bin)),
    rows);
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'My List' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'My List' }))),
    h('div', { class: 'pp-screen-body' },
      card,
      PanPan.PrimaryButton({ onClick: onScan, children: [PanPan.Emoji({ name: 'receipt', size: 28, alt: '' }), h('span', {}, 'Scan my receipt')] })));

  /** "Delete this list?" beside the bin; a tap outside or ✕ keeps it */
  function openConfirm() {
    if (confirm) return;
    confirm = h('div', { class: 'pp-list-confirm' },
      h('div', { class: 'pp-confirm is-new', role: 'dialog', 'aria-label': 'Delete this list?', 'data-pp-popup': true, onKeydown: (e) => { if (e.key === 'Escape') closeConfirm(); } },
        PanPan.Emoji({ name: 'bin', size: 24, alt: '' }),
        h('button', { type: 'button', class: 'pp-confirm-btn', 'aria-label': 'Yes, delete the list', onClick: () => { closeConfirm(); scene.actions.deleteList(); } }, PanPan.Emoji({ name: 'done', size: 22, alt: '' })),
        h('button', { type: 'button', class: 'pp-confirm-btn', 'aria-label': 'Keep the list', 'data-pp-dismiss': true, onClick: closeConfirm }, '✕')));
    card.append(confirm);
    confirm.querySelector('[data-pp-dismiss]').focus();
  }
  function closeConfirm() {
    confirm?.remove();
    confirm = null;
    if (!bin.hidden) bin.focus();
  }

  function drawRow({ entryId }) {
    const { icon, label, packs, bought, itemId, tag, tagLabel } = scene.rows[entryId];
    const row = PanPan.ListRow({
      className: tag ? 'pp-list-row has-tag' : 'pp-list-row', emoji: icon, checked: bought, onChange: (e) => onTick(entryId, e.target.checked),
      qty: packs, qtyLabel: 'How many ' + label, onLess: () => scene.actions.less(entryId), onMore: () => scene.actions.more(entryId),
      ...(tag ? { tag, tagLabel, onTag: () => router.go('macroedit', { itemId }) } : {}),
      children: h('span', { class: bought && 'pp-list-bought' }, label),
    });
    row.dataset.entry = entryId;
    return row;
  }

  return {
    el,
    show(newScene) {
      scene = newScene;
      bin.hidden = false;
    },
    groups(groups) {
      const focused = rows.contains(document.activeElement) ? document.activeElement : null;
      const row = focused?.closest('[data-entry]');
      const at = row ? controls(row).indexOf(focused) : -1;
      const scroll = rows.scrollTop;
      rows.replaceChildren(...[...groups].map(([category, entries]) => h('section', { class: 'pp-list-group', 'aria-label': category },
        h('h3', { class: 'caption pp-muted pp-list-caption' }, category), entries.map(drawRow))));
      rows.scrollTop = scroll;
      const again = row && rows.querySelector(`[data-entry="${row.dataset.entry}"]`);
      if (again) controls(again)[at]?.focus();
    },
    progress(bought, total) {
      count.textContent = `${bought} of ${total} in the basket`;
    },
    empty() {
      closeConfirm();
      scene = null;
      bin.hidden = true;
      count.textContent = '';
      rows.replaceChildren(h('div', { class: 'body pp-list-empty' }, 'No list yet. Pick foods on Shopping Day, then press Make shopping list.'));
    },
  };
}

/** A row's tick, tag and stepper buttons, in order */
const controls = (row) => [...row.querySelectorAll('input, button')];
