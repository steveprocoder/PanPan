/* Helper, not on class diagram · tests for core/router.js: the screen stack, go and back, unknown screens, taps during a shuffle, the shuffle classes, reduced motion, route params, resume() and keepBelow (needs a page: runs in the browser, or in Node with a DOM) */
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
class LogController extends Controller {
  enter(params) {
    this.name = params.name ?? '?';
    log.push('enter ' + JSON.stringify(params));
  }
  resume() {
    log.push('resume ' + this.name);
  }
  leave() {
    log.push('leave ' + this.name);
  }
}

const ROUTES = [
  { name: 'a', view: AView },
  { name: 'b', view: BView, controller: SlowController },
  { name: 'c', view: AView },
  { name: 'zoom', view: BView, transition: 'none' },
  { name: 'base', view: AView, controller: LogController, params: { name: 'base', size: 1 } },
  { name: 'over', view: BView, controller: LogController, params: { name: 'over' }, transition: 'none', keepBelow: true },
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

export async function routeParamsSitUnderTheOnesGiven() {
  log.length = 0;
  const { router } = setUp({ reduced: true });
  await router.go('base');
  await router.go('base', { size: 2, extra: true });
  deepEqual(log, ['enter {"name":"base","size":1}', 'enter {"name":"base","size":2,"extra":true}']);
}

export async function backResumesTheScreenBelow() {
  log.length = 0;
  const { router } = setUp({ reduced: true });
  await router.go('base');
  await router.go('over');
  log.length = 0;
  await router.back();
  deepEqual(log, ['leave over', 'resume base'], 'the closing screen leaves first');
  await router.go('a');
  await router.go('c');
  equal(await router.back(), true, 'a screen without a controller is fine');
}

export async function keepBelowLeavesTheScreenBelowInThePage() {
  const { router, phone } = setUp();
  await router.go('base');
  const below = phone.firstChild;
  await router.go('over');
  equal(phone.children.length, 2);
  assert(phone.firstChild === below, 'the screen below is still there, underneath');
  assert(below.hasAttribute('inert'), 'and takes no taps or focus');
  assert(!phone.lastChild.hasAttribute('inert'), 'the top one does');
  await router.back();
  equal(phone.children.length, 1, 'back only takes the top one away');
  assert(phone.firstChild === below && !below.hasAttribute('inert'), 'the screen below works again');
}

export async function leavingAKeepBelowScreenForANormalOneAndBack() {
  for (const reduced of [true, false]) {
    const { router, phone } = setUp({ reduced });
    await router.go('base');
    await router.go('over');
    const [below, over] = phone.children;
    await router.go('a');
    equal(phone.children.length, 1, 'a normal screen stands alone');
    await router.back();
    equal(phone.children.length, 2, 'both are back');
    assert(phone.children[0] === below && phone.children[1] === over, 'in the same order');
    await router.back();
    equal(phone.children.length, 1);
    deepEqual(router.stack, ['base']);
  }
}

export async function replaceTakesTheCurrentScreenOffTheStack() {
  for (const reduced of [true, false]) {
    log.length = 0;
    const { router, phone } = setUp({ reduced });
    await router.go('base');
    await router.go('a');
    const old = phone.lastChild;
    equal(await router.go('c', {}, { replace: true }), true);
    deepEqual(router.stack, ['base', 'c'], 'c took the place of a');
    equal(phone.children.length, 1);
    assert(!phone.contains(old), 'the replaced screen left the page');
    equal(await router.back(), true);
    deepEqual(router.stack, ['base'], 'back goes past the replaced screen');
  }
}

export async function replaceClosesTheReplacedScreen() {
  log.length = 0;
  const { router } = setUp({ reduced: true });
  await router.go('base');
  await router.go('b', { n: 1 });
  log.length = 0;
  await router.go('c', {}, { replace: true });
  deepEqual(log, ['leave'], 'the replaced controller is told (a camera stops there)');
}

export async function belowPutsScreensUnderTheNewOneAndBackLandsOnThem() {
  for (const reduced of [true, false]) {
    log.length = 0;
    const { router, phone } = setUp({ reduced });
    await router.go('a');
    await router.go('c');
    await router.go('base', { name: 'new' }, { replace: true, below: [{ name: 'base', params: { name: 'under' } }] });
    deepEqual(router.stack, ['a', 'base', 'base'], '[a, c] became [a, under, new]');
    equal(phone.children.length, 1, 'only the top one is in the page');
    assert(log.indexOf('enter {"name":"under","size":1}') < log.indexOf('enter {"name":"new","size":1}'), 'the one below is entered first');
    log.length = 0;
    await router.back();
    deepEqual(log, ['leave new', 'resume under'], 'back lands on the one below, which can show what changed');
    deepEqual(router.stack, ['a', 'base']);
    equal(phone.children.length, 1);
    await router.back();
    deepEqual(router.stack, ['a'], 'then on where it was opened from');
  }
}

export async function belowWithoutReplaceStacksOnTopOfTheCurrentScreen() {
  const { router } = setUp({ reduced: true });
  await router.go('a');
  await router.go('c', {}, { below: [{ name: 'b', params: { n: 2 } }] });
  deepEqual(router.stack, ['a', 'b', 'c']);
}

export async function aboveClosesEveryScreenOverThatOne() {
  for (const reduced of [true, false]) {
    log.length = 0;
    const { router, phone } = setUp({ reduced });
    await router.go('base');
    await router.go('a');
    await router.go('b', { n: 1 });
    log.length = 0;
    equal(await router.go('c', {}, { above: 'base' }), true);
    deepEqual([router.stack, phone.children.length], [['base', 'c'], 1], '[base, a, b] became [base, c]');
    assert(log.includes('leave'), 'the closed screens are told');
    await router.back();
    deepEqual(router.stack, ['base']);
  }
}

export async function replaceAndBelowAreIgnoredWhileAScreenChangesAndRefuseUnknownScreens() {
  const { router } = setUp();
  await router.go('a');
  const first = router.go('b', { n: 1 });
  equal(await router.go('c', {}, { replace: true, below: [{ name: 'a' }] }), false, 'busy: ignored');
  await first;
  deepEqual(router.stack, ['a', 'b'], 'nothing changed');
  await rejects(() => router.go('c', {}, { below: [{ name: 'nowhere' }] }), 'an unknown screen below is refused');
  deepEqual(router.stack, ['a', 'b']);
}

export async function backToClosesEveryScreenAboveWithOneChange() {
  const { router, phone } = setUp();
  await router.go('base');
  await router.go('a');
  await router.go('over');
  await router.go('c');
  log.length = 0;
  equal(await router.backTo('base'), true);
  deepEqual(router.stack, ['base']);
  equal(phone.children.length, 1);
  deepEqual(log, ['leave over', 'resume base'], 'the screens between are closed, and never resumed');
}

export async function backToAScreenThatIsNotBelowDoesNothing() {
  const { router } = setUp({ reduced: true });
  await router.go('a');
  await router.go('c');
  equal(await router.backTo('b'), false, 'not open');
  equal(await router.backTo('c'), false, 'already on top');
  const opening = router.go('b', { n: 1 });
  equal(await router.backTo('a'), false, 'a screen is still opening');
  await opening;
  deepEqual(router.stack, ['a', 'c', 'b']);
}

export async function backWhenIdleWaitsForTheScreenToFinishOpening() {
  const { router } = setUp({ reduced: true });
  let closed;
  class EmptyController extends Controller {
    enter() {
      closed = router.backWhenIdle();
    }
  }
  router.register([{ name: 'empty', view: AView, controller: EmptyController }]);
  await router.go('a');
  equal(await router.go('empty'), true);
  equal(await closed, true);
  deepEqual(router.stack, ['a']);
  await router.go('c');
  equal(await router.backWhenIdle(), true, 'and it is an ordinary back when nothing is running');
  deepEqual(router.stack, ['a']);
}
