/* Helper, not on class diagram · tests for the notification banner on a page (they need one): what it shows, one at a time, going away, and staying put while screens change */
import { mountBanner } from '../views/banner.js';
import { Router } from '../../../core/router.js';
import { View } from '../../../core/base/View.js';
import { emit } from '../../../core/event-bus.js';
import { h } from '../../../core/dom.js';
import { assert, equal } from '../../../tools/assert.js';

async function withPhone(ms, test) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const stop = mountBanner(phone, { ms });
  try {
    await test({ phone, stop, banners: () => [...phone.querySelectorAll('.pp-banner')] });
  } finally {
    stop();
    phone.remove();
  }
}
const show = (more) => emit('notification:shown', { kind: 'phone', icon: 'milk', title: 'PanPan', text: 'Milk goes off today', ...more });
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function theBannerShowsTheAlertWithTheMockBadgeThenGoes() {
  await withPhone(60, async ({ banners }) => {
    show();
    const [banner] = banners();
    equal(banner.getAttribute('role'), 'status');
    equal(banner.querySelector('.pp-toast-text').textContent, 'PanPanMilk goes off today');
    equal(banner.querySelector('.pp-mock').textContent, 'Mock');
    equal(getComputedStyle(banner).animationName, 'none', 'no slide when motion is reduced');
    show({ kind: 'timer' });
    equal(banners()[0].querySelector('.pp-mock'), null, 'a cooking timer is real');
    await wait(100);
    equal(banners().length, 0);
  });
}

export async function oneBannerAtATimeAndNoneForTheWatch() {
  await withPhone(5000, async ({ banners, stop }) => {
    show();
    show({ text: 'Bread goes off tomorrow' });
    equal(banners().length, 1);
    assert(banners()[0].textContent.includes('Bread'));
    show({ kind: 'watch', text: 'On the watch' });
    assert(banners()[0].textContent.includes('Bread'), "the watch's alert is not on the phone");
    stop();
    equal(banners().length, 0);
    show();
    equal(banners().length, 0, 'stopped');
  });
}

export async function theBannerStaysWhileScreensChange() {
  await withPhone(5000, async ({ phone, banners }) => {
    const router = new Router();
    router.mount(phone);
    router.register([{ name: 'a', view: View }, { name: 'b', view: View }, { name: 'over', view: View, keepBelow: true }]);
    show();
    for (const step of [() => router.go('a'), () => router.go('b'), () => router.back(), () => router.go('over')]) {
      await step();
      equal(banners().length, 1);
    }
    equal(phone.querySelectorAll('.pp-door').length, 2, 'the see-through screen and the one below it');
    equal(phone.querySelector('.pp-door').hasAttribute('inert'), true, 'the doors are still in order, the top one last');
  });
}
