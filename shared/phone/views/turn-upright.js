/* Helper, not on class diagram · "Turn your phone upright", over everything while a phone is held sideways. panpan.css section 9 decides when it shows: a website can't lock a phone's rotation */
import { h } from '../../../core/dom.js';

const LOGO = new URL('../../../design-system/assets/panpan-logo.png', import.meta.url).href;

/** Adds it to the page. The result, whenUpright(), resolves once it isn't showing: screens measure the phone as they open, so the first one waits for it */
export function mountTurnUpright(shell) {
  const cover = h('div', { class: 'pp-turn', role: 'status' }, h('img', { class: 'pp-logo pp-turn-logo', src: LOGO, alt: '' }), h('div', { class: 'body' }, 'Turn your phone upright'));
  shell.append(cover);
  const upright = () => getComputedStyle(cover).display === 'none';
  return () => new Promise((resolve) => {
    if (upright()) {
      resolve();
      return;
    }
    const look = () => {
      if (!upright()) return;
      removeEventListener('resize', look);
      resolve();
    };
    addEventListener('resize', look);
  });
}
