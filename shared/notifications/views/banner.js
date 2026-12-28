/* Helper, not on class diagram · the notification banner: slides down over any screen when the engine says a phone notification was shown (the prototype's .pp-banner) */
import { h } from '../../../core/dom.js';
import { on } from '../../../core/event-bus.js';
import { PanPan } from '../../../design-system/components/index.js';
import { NOTIFIER } from '../services/notifier-config.js';

/** A banner stays this long (the prototype's 4000 ms) */
const BANNER_MS = 4000;

/**
 * mountBanner(phone, { ms }) listens for 'notification:shown' and draws each one in the phone, above every screen. core/app.js calls it once.
 * A watch's alert is for the watch, so it has no banner. Only kind 'phone' stands in for a real phone notification, so only that has a Mock badge: 'app' is the app's own message (core/app.js), and 'timer' a cooking timer that rings in the app. A new banner replaces the last one. Returns a function that stops and clears.
 */
export function mountBanner(phone, { ms = BANNER_MS } = {}) {
  let banner = null;
  let timer = 0;
  const hide = () => {
    clearTimeout(timer);
    banner?.remove();
    banner = null;
  };
  const stop = on('notification:shown', ({ kind, icon, title, text }) => {
    if (kind === 'watch') return;
    hide();
    banner = h('div', { class: 'pp-banner is-new', role: 'status' },
      PanPan.Emoji({ name: icon, size: 30, alt: '' }),
      h('div', { class: 'pp-toast-text' }, h('div', { class: 'pp-banner-title' }, title), h('div', {}, text)),
      NOTIFIER === 'mock' && kind === 'phone' ? h('span', { class: 'pp-mock' }, 'Mock') : null);
    phone.append(banner);
    timer = setTimeout(hide, ms);
  });
  return () => {
    stop();
    hide();
  };
}
