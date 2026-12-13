/* Helper, not on class diagram · tests for core/router.js: the screen stack, go and back, unknown screens, taps during a shuffle, the shuffle classes and reduced motion (needs a page: runs in the browser, or in Node with a DOM) */
import { Router } from '../router.js';
import { View } from '../base/View.js';
import { Controller } from '../base/Controller.js';
import { h } from '../dom.js';
import { assert, equal, deepEqual, rejects } from '../../tools/assert.js';

class AView extends View {
  render() {
    this.el = h('div', { class: 'pp-screen', 'data-test': 'a' });
    return this.el;
  }
}
class BView extends AView {}

const log = [];
class SlowController extends Controller {
  async enter(params) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    log.push('enter ' + params.n);
  }
  leave() {
    log.push('leave');
  }
}

const ROUTES = [
  { name: 'a', view: AView },
  { name: 'b', view: BView, controller: SlowController },
  { name: 'c', view: AView },
  { name: 'zoom', view: BView, transition: 'none' },
];

/** A router on its own phone, so tests don't touch the app's. */
function setUp({ reduced = false } = {}) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': reduced ? 'reduced' : null });
  const router = new Router();
  router.mount(phone);
  router.register(ROUTES);
  return { router, phone };
}

const systemReduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function goAndBackMoveThroughTheStack() {
  const { router, phone } = setUp();
  await router.go('a');
  equal(router.current, 'a');
  equal(await router.go('c'), true);
  deepEqual(router.stack, ['a', 'c']);
  equal(phone.children.length, 1, 'only the top screen stays in the page');
  equal(await router.back(), true);
  deepEqual(router.stack, ['a']);
  equal(phone.children.length, 1);
  assert(phone.firstChild.classList.contains('pp-door'), 'each screen sits in a door');
  assert(phone.firstChild.querySelector('.pp-door-face'), 'with a door face');
  equal(phone.firstChild.dataset.door, 'n');
}

export async function anUnknownScreenThrows() {
  const { router } = setUp();
  await rejects(() => router.go('nowhere'), "expected 'nowhere' to be refused");
}

export async function backWithOneScreenOpenDoesNothing() {
  const { router } = setUp();
  await router.go('a');
  equal(await router.back(), false);
  deepEqual(router.stack, ['a']);
}

export async function waitsForEnterBeforeTheShuffle() {
  log.length = 0;
  const { router } = setUp({ reduced: true });
  await router.go('a');
  await router.go('b', { n: 1 });
  deepEqual(log, ['enter 1'], 'enter(params) ran before go() finished');
  await router.back();
  deepEqual(log, ['enter 1', 'leave']);
}

export async function tapsAreIgnoredWhileAScreenChanges() {
  const { router } = setUp();
  await router.go('a');
  const opening = router.go('b', { n: 2 });
  equal(router.busy, true);
  equal(await router.go('c'), false, 'a second go is ignored');
  equal(await router.back(), false, 'back is ignored too');
  await opening;
  deepEqual(router.stack, ['a', 'b']);
  equal(router.busy, false);
}

export async function theShuffleUsesTheCardClasses() {
  if (systemReduced()) return; // this device asks for reduced motion, so there is no shuffle to see
  const { router, phone } = setUp();
  await router.go('a');
  const going = router.go('c');
  await tick();
  const [leaving, arriving] = phone.children;
  assert(leaving.classList.contains('is-card-out') && arriving.classList.contains('is-card-up'), 'forward: out and up');
  equal(leaving.dataset.door, 'y');
  assert(arriving.hasAttribute('inert'), 'moving screens take no taps');
  await going;
  equal(phone.children.length, 1);
  equal(phone.firstChild.className, 'pp-door', 'classes are cleaned up');
  const returning = router.back();
  await tick();
  const [goingAway, comingBack] = phone.children;
  assert(goingAway.classList.contains('is-card-down') && comingBack.classList.contains('is-card-back'), 'back: down and back');
  await returning;
  equal(phone.children.length, 1);
}

export async function reducedMotionSkipsTheShuffle() {
  const { router, phone } = setUp({ reduced: true });
  await router.go('a');
  const going = router.go('c');
  await tick();
  equal(phone.querySelectorAll('.is-card-out, .is-card-up').length, 0, 'no shuffle classes');
  await going;
  equal(phone.children.length, 1, 'the old screen is gone at once');
}

export async function aRouteCanTurnTheShuffleOff() {
  const { router, phone } = setUp();
  await router.go('a');
  const going = router.go('zoom');
  await tick();
  equal(phone.querySelectorAll('[class*="is-card-"]').length, 0, "transition: 'none'");
  await going;
  equal(router.current, 'zoom');
}
