/* Helper, not on class diagram · MOCK notification engine: says a notification was shown, like the prototype's pushPreview(), and pairs any device after a wait like its pairWatch(), until a real engine is added beside it (Phase 4) */
import { emit } from '../../../core/event-bus.js';

/** How long pairing takes (the prototype's 1500 ms) */
const PAIR_MS = 1500;

/**
 * What it fakes (listed in the notifications README): no push is sent. notify() emits 'notification:shown' { kind, icon, title, text }
 * and the banner (views/banner.js) draws it inside the app. index.html?notify=fail makes every notification fail, so the fallback can be tried.
 *
 * new MockNotifier()                       reads the page's address
 * new MockNotifier({ search, pairMs })     others (tests)
 */
export class MockNotifier {
  name = 'mock';

  #fails;
  #pairMs;

  constructor({ search = globalThis.location?.search ?? '', pairMs = PAIR_MS } = {}) {
    this.#fails = new URLSearchParams(search).get('notify') === 'fail';
    this.#pairMs = pairMs;
  }

  /** True once the banner was told, false with ?notify=fail */
  async notify({ kind, icon, title, text }) {
    if (this.#fails) return false;
    emit('notification:shown', { kind, icon, title, text });
    return true;
  }

  /** Any device pairs, after a wait (none when motion is reduced or there is no page) */
  async pair(deviceType, deviceId) {
    if (!deviceId) return false;
    if (this.#pairMs && !motionReduced()) await new Promise((resolve) => { setTimeout(resolve, this.#pairMs); });
    return true;
  }
}

function motionReduced() {
  if (typeof document === 'undefined') return true;
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.querySelector('.pp-phone')?.closest('[data-motion="reduced"]'));
}
