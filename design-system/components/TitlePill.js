/* Helper, not on class diagram · PanPan.TitlePill: the screen title, a button that goes Home (the prototype's TitlePill did nothing when tapped) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {*} props.children          the title text
 * @param {string} [props.className]  goes on the <button>
 * @param {Function} [props.onClick]   instead of going Home (a screen that asks something first). Without it core/title-home.js takes the tap
 * @returns {HTMLDivElement} div.pp-title-row > h1.pp-title-heading > button.pp-title
 */
export function TitlePill(props = {}) {
  return h('div', { class: 'pp-title-row' },
    h('h1', { class: 'pp-title-heading' },
      h('button', {
        type: 'button', class: cx('pp-title pp-press pp-shine pp-fit title', props.className), title: 'Go to Home',
        'data-pp-home': !props.onClick, onClick: props.onClick,
      }, props.children)));
}
