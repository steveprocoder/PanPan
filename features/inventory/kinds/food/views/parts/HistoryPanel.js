/* Helper, not on class diagram · the history pop-up in My Kitchen: the latest changes, each with an Undo */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

const LABEL = 'History of food you binned or ate';
/** The picture for what happened; food that was eaten or used up gets a plate */
const HOW = { bin: { name: 'bin', alt: 'Binned' }, add: { name: 'kitchen', alt: 'Added' }, edit: { name: 'list', alt: 'Changed' } };

const plateMark = (alt) => h('span', { class: 'pp-history-plate', ...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true }) });

/**
 * HistoryPanel({ onUndo, onClose }) → { el, focus(), update(items, words) }
 *   items    InventoryTransactions, newest first
 *   words    { transactionId: { icon, name, time, undoLabel } } (food-changes.js)
 */
export function HistoryPanel({ onUndo, onClose }) {
  const rows = h('div', { class: 'pp-history-rows' });
  const close = h('button', { type: 'button', class: 'pp-icon-button', 'data-pp-dismiss': 'true', 'aria-label': 'Close history', onClick: onClose }, '✕');
  const el = h('div', { class: 'pp-history', onKeydown: (e) => { if (e.key === 'Escape') onClose(); } },
    h('button', { type: 'button', class: 'pp-history-scrim', tabindex: -1, 'aria-label': 'Close history', onClick: onClose }),
    h('div', { class: 'pp-history-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': LABEL, 'data-pp-popup': 'true' },
      h('div', { class: 'pp-history-head' }, h('span', { class: 'title', 'aria-hidden': true }, '↺'), close),
      rows));

  const row = (item, { icon, name, time, undoLabel }) => h('div', { class: ['pp-history-row', item.reversed && 'is-undone'], 'data-change': item.transactionId },
    PanPan.Emoji({ name: icon, size: 32, alt: name }),
    h('span', { class: 'body pp-muted pp-history-time' }, time),
    HOW[item.transactionType] ? PanPan.Emoji({ ...HOW[item.transactionType], size: 24 }) : plateMark(item.getDescription()),
    item.reversed
      ? h('span', { class: 'pp-history-done' }, PanPan.Emoji({ name: 'done', size: 22, alt: 'Undone' }))
      : h('button', { type: 'button', class: 'pp-history-undo', 'aria-label': undoLabel, onClick: () => onUndo(item.transactionId) }, h('span', { 'aria-hidden': true }, '↺')));

  return {
    el,
    focus: () => close.focus(),
    update(items, words) {
      const hadFocus = rows.contains(document.activeElement);
      rows.replaceChildren(...(items.length
        ? items.map((item) => row(item, words[item.transactionId]))
        : [h('div', { class: 'pp-history-empty', role: 'img', 'aria-label': 'Nothing binned or eaten yet' }, PanPan.Emoji({ name: 'bin', size: 32, alt: '' }), plateMark())]));
      if (hadFocus) close.focus();
    },
  };
}
