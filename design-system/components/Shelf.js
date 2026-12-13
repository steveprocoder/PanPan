/* Helper, not on class diagram · PanPan.Shelf: a cupboard or fridge shelf holding up to 5 tiles (port of the prototype's Shelf) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {Node|Node[]} [props.children]   the tiles (EmojiTile); only the first 5 are shown
 * @param {string} [props.className]
 * @returns {HTMLDivElement} div.pp-shelf
 */
export function Shelf(props = {}) {
  const tiles = [props.children].flat(Infinity).filter((child) => child != null && typeof child !== 'boolean');
  return h('div', { class: cx('pp-shelf', props.className) },
    h('div', { class: 'pp-shelf-items' }, tiles.slice(0, 5)),
    h('div', { class: 'pp-plank' }));
}
