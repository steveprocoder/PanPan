/* Helper, not on class diagram · tests for core/browser-back.js with a pretend browser history: it follows the screens, Back presses the screen's own Back button or closes its pop-up, and a screen that stays keeps its place (needs a page) */
import { followBrowserBack } from '../browser-back.js';
import { Router } from '../router.js';
import { followTitle } from '../title-home.js';
import { View } from '../base/View.js';
import { h } from '../dom.js';
import { deepEqual, equal } from '../../tools/assert.js';

const wait = () => new Promise((resolve) => { setTimeout(resolve, 10); });

/** A router on its own phone, and a browser history that works as the real one: go() moves later, then says so */
function setUp() {
  const entries = [null];
  let at = 0;
  const page = new EventTarget();
  page.history = {
    pushState: (state) => { entries.splice(at + 1, Infinity, state); at += 1; },
    replaceState: (state) => { entries[at] = state; },
    go: (by) => setTimeout(() => {
      at += by;
      page.dispatchEvent(Object.assign(new Event('popstate'), { state: entries[at] }));
    }),
  };
  const asked = { stays: false };
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  const router = new Router();
  class AView extends View {
    render() {
      this.el = h('div', {}, h('button', { class: 'pp-back', onClick: () => { if (!asked.stays) router.back(); } }));
      return this.el;
    }
  }
  router.mount(phone);
  router.register(['home', 'one', 'two'].map((name) => ({ name, view: AView })));
  followBrowserBack(router, phone, { page });
  return { router, phone, asked, back: async () => { page.history.go(-1); await wait(); await wait(); }, at: () => at };
}

export async function theBrowsersBackClosesTheScreenOnTop() {
  const { router, back, at } = setUp();
  await router.go('home');
  equal(at(), 0, 'from the first screen Back leaves the app');
  await router.go('one');
  await router.go('two');
  equal(at(), 2);
  await back();
  deepEqual([router.stack, at()], [['home', 'one'], 1]);
  await back();
  deepEqual([router.stack, at()], [['home'], 0]);
}

export async function theAppsOwnBackMovesTheBrowserToo() {
  const { router, back, at } = setUp();
  await router.go('home');
  await router.go('one');
  await router.go('two');
  await router.backTo('home');
  await wait();
  deepEqual([router.stack, at()], [['home'], 0]);
  await router.go('one');
  await back();
  deepEqual([router.stack, at()], [['home'], 0]);
}

export async function aScreenThatAsksFirstStays() {
  const { router, phone, asked, back, at } = setUp();
  await router.go('home');
  await router.go('one');
  asked.stays = true;
  await back();
  deepEqual([router.stack, at()], [['home', 'one'], 1], 'and Back works the next time');
  let closed = 0;
  const popUp = h('div', { 'data-pp-popup': true }, h('button', { 'data-pp-dismiss': true, onClick: () => { closed += 1; popUp.remove(); } }));
  phone.querySelector('.pp-door').append(popUp);
  asked.stays = false;
  await back();
  deepEqual([closed, router.stack], [1, ['home', 'one']], 'a pop-up goes first');
  await back();
  deepEqual(router.stack, ['home']);
}

export async function aTapOnTheTitleGoesHome() {
  const { router, phone, at } = setUp();
  followTitle(router, phone);
  await router.go('home');
  await router.go('one');
  await router.go('two');
  phone.querySelector('.pp-door').append(h('button', { 'data-pp-home': true }, h('span', {}, 'Two')));
  phone.querySelector('[data-pp-home] span').click();
  await wait();
  await wait();
  deepEqual([router.stack, at()], [['home'], 0], 'every screen above Home has closed');
}
