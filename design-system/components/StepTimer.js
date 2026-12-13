/* Helper, not on class diagram · PanPan.StepTimer: the cooking timer on a recipe step (Cook with phone, Cook with AR) (port of the prototype's StepTimer) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';
import { Emoji } from './Emoji.js';

/**
 * @param {Object} props
 * @param {'idle'|'running'|'paused'|'done'} [props.state='idle']
 * @param {string} props.time          "9:41"
 * @param {number} [props.pct=100]     how much is left, 0 to 100
 * @param {boolean} [props.mock]       show the Mock pill (alerts with the app closed are faked)
 * @param {string} props.label         the timer's accessible name
 * @param {Function} [props.onStart]   idle
 * @param {Function} [props.onPause]   running
 * @param {Function} [props.onResume]  paused
 * @param {Function} [props.onCancel]  running, paused or done
 * @returns {HTMLDivElement} div.pp-timer
 */
export function StepTimer(props = {}) {
  const st = props.state || 'idle';
  const btn = (label, glyph, fn, go) => h('button', { type: 'button', class: cx('pp-timer-btn', go && 'is-go'), 'aria-label': label, onClick: fn }, glyph);
  return h('div', { class: cx('pp-timer', 'is-' + st), role: 'timer', 'aria-label': props.label },
    Emoji({ name: st === 'done' ? 'done' : 'timer', size: 30, alt: '' }),
    h('div', { class: 'pp-timer-main' },
      h('span', { class: 'pp-timer-time', 'aria-live': st === 'done' ? 'assertive' : 'off' }, props.time),
      h('span', { class: 'pp-timer-bar', 'aria-hidden': true }, h('span', { style: { width: (props.pct == null ? 100 : props.pct) + '%' } }))),
    props.mock ? h('span', { class: 'pp-mock' }, 'Mock') : null,
    st === 'idle' ? btn('Start the timer', '▶︎', props.onStart, true) : null,
    st === 'running' ? btn('Pause the timer', '❚❚', props.onPause) : null,
    st === 'paused' ? btn('Resume the timer', '▶︎', props.onResume, true) : null,
    st !== 'idle' ? btn(st === 'done' ? 'Clear the timer' : 'Cancel the timer', '✕', props.onCancel) : null);
}
