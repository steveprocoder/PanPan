/* Helper, not on class diagram · PanPan.TitlePill: the screen title (port of the prototype's TitlePill) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {*} props.children          the title text
 * @param {string} [props.className]  goes on the <h1>
 * @returns {HTMLDivElement} div.pp-title-row > h1.pp-title
 */
export function TitlePill(props = {}) {
  return h('div', { class: 'pp-title-row' },
    h('h1', { class: cx('pp-title pp-shine pp-fit title', props.className) }, props.children));
}
