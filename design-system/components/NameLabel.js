/* Helper, not on class diagram · PanPan.NameLabel: the small name bubble under or over a tile (port of the prototype's NameLabel) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {*} props.children                the name
 * @param {'down'|'up'} [props.direction]   'up' points the tail up (is-up)
 * @param {string} [props.className]
 * @returns {HTMLSpanElement} span.pp-bubble
 */
export function NameLabel(props = {}) {
  return h('span', { class: cx('pp-bubble pp-fit caption', props.direction === 'up' && 'is-up', props.className) }, props.children);
}
