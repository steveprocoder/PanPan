/* Helper, not on class diagram · tests for MakingUp, the loading picture on Recipe ideas (it needs a page): the foods it tosses, PanPan's drawings, the bar, the line and the Mock badge, showing it again, and taking it away */
import { h } from '../../../../core/dom.js';
import { PanPan } from '../../../../design-system/components/index.js';
import { MakingUp } from '../views/parts/MakingUp.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const src = (name) => PanPan.Emoji({ name }).src;
const tossed = (el) => [...el.querySelectorAll('.pp-toss-food img')].map((img) => img.src);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** A MakingUp on a page, taken away again after the test */
async function onPage(test) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const picture = MakingUp();
  phone.append(picture.el);
  try {
    await test(picture);
  } finally {
    phone.remove();
  }
}

export async function itShowsTheFoodsPanPanTheBarAndTheLine() {
  await onPage(async ({ el, start }) => {
    equal(el.hidden, true, 'hidden until it is started');
    start({ since: Date.now(), icons: ['eggs', 'banana', 'tomato', 'cheese'] });
    equal(el.hidden, false);
    deepEqual(tossed(el), ['eggs', 'banana', 'tomato', 'cheese'].map(src));
    const foods = [...el.querySelectorAll('.pp-toss-food')];
    deepEqual([foods[0].parentNode.children.length, foods.map((food) => food.style.getPropertyValue('--pp-toss-at'))], [4, ['0', '1', '2', '3']], 'the foods alone in their div, in order');
    equal(el.querySelector('.pp-toss').style.getPropertyValue('--pp-toss-of'), '4');
    deepEqual([...el.querySelectorAll('[data-layer]')].map((layer) => layer.dataset.layer),
      ['legs', 'arm-left', 'arm-right', 'pan-back', 'pan-front', 'mouth', 'eyes-open', 'eyes-closed']);
    assert(el.querySelector('[data-layer="legs"]').src.endsWith('/design-system/assets/toss-legs.svg'));
    const bar = el.querySelector('.pp-toss-bar');
    deepEqual([bar.getAttribute('role'), bar.getAttribute('aria-label'), el.querySelector('.pp-toss').getAttribute('aria-hidden')], ['progressbar', 'Making something up', 'true']);
    const line = el.querySelector('.pp-toss-line');
    deepEqual([line.textContent, line.getAttribute('role'), el.querySelector('.pp-mock'), el.querySelector('.pp-toss-scene').dataset.state], ['Making something up…', 'status', null, 'loading']);
  });
}

export async function withFewerThanThreeTomatoMushroomAndCarrotFillUpNeverTwice() {
  await onPage(async ({ el, start, stop }) => {
    for (const [icons, shown] of [
      [['eggs'], ['eggs', 'tomato', 'mushroom']],
      [['tomato'], ['tomato', 'mushroom', 'carrot']],
      [['eggs', 'tomato'], ['eggs', 'tomato', 'mushroom']],
      [[], ['tomato', 'mushroom', 'carrot']],
      [['eggs', 'banana', 'cheese'], ['eggs', 'banana', 'cheese']],
      [['eggs', 'banana', 'cheese', 'tomato', 'milk'], ['eggs', 'banana', 'cheese', 'tomato']],
    ]) {
      start({ since: Date.now(), icons });
      deepEqual(tossed(el), shown.map(src), icons.join(', '));
      stop();
    }
  });
}

export async function theMockBadgeShowsInTheDemoOnly() {
  await onPage(async ({ el, start }) => {
    start({ since: Date.now(), icons: ['eggs'] }, { mock: true });
    equal(el.querySelector('.pp-toss-scene .pp-mock').textContent, 'Mock');
  });
}

export async function startedAgainWhileItShowsNothingChanges() {
  await onPage(async ({ el, start }) => {
    start({ since: Date.now(), icons: ['eggs'] });
    const scene = el.querySelector('.pp-toss-scene');
    start({ since: Date.now(), icons: ['banana', 'cheese', 'milk'] });
    deepEqual([el.querySelector('.pp-toss-scene') === scene, tossed(el)[0]], [true, src('eggs')]);
  });
}

export async function theBarGoesOnWhereItWas() {
  await onPage(async ({ el, start }) => {
    start({ since: Date.now() - 3000, icons: ['eggs'] });
    const gone = parseFloat(el.querySelector('.pp-toss-scene').style.getPropertyValue('--pp-toss-gone'));
    assert(gone <= -3000 && gone > -3200, `--pp-toss-gone is ${gone}`);
  });
}

export async function doneCatchesTheFoodThenGoes() {
  await onPage(async ({ el, start, stop }) => {
    start({ since: Date.now(), icons: ['eggs'] });
    const scene = el.querySelector('.pp-toss-scene');
    stop({ done: true });
    stop({ done: true });
    deepEqual([scene.dataset.state, el.classList.contains('is-done'), el.hidden], ['ready', true, false]);
    await wait(650); // no animation in the test runner: the timer takes it away
    deepEqual([el.hidden, el.children.length, el.classList.contains('is-done')], [true, 0, false]);
  });
}

export async function withoutDoneItGoesAtOnceAndCanComeBack() {
  await onPage(async ({ el, start, stop }) => {
    stop(); // nothing to stop
    start({ since: Date.now(), icons: ['eggs'] });
    stop();
    deepEqual([el.hidden, el.children.length], [true, 0]);
    start({ since: Date.now(), icons: ['eggs'] });
    stop({ done: true });
    start({ since: Date.now(), icons: ['banana'] }); // asked again while it went
    deepEqual([el.querySelector('.pp-toss-scene').dataset.state, el.classList.contains('is-done'), tossed(el)[0]], ['loading', false, src('banana')]);
  });
}

export async function offThePageDoneGoesAtOnce() {
  const { el, start, stop } = MakingUp();
  start({ since: Date.now(), icons: ['eggs'] });
  stop({ done: true });
  deepEqual([el.hidden, el.children.length], [true, 0]);
}
