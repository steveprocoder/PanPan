/* Helper, not on class diagram · tests for design-system/components: each component returns the prototype's root element, classes and attributes (needs a page: runs in the browser, or in Node with a DOM) */
import { PanPan } from '../index.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

/** Assert the element's tag and that it has every class. */
function root(el, tag, classes) {
  equal(el.tagName.toLowerCase(), tag, 'tag');
  for (const name of classes.split(' ')) assert(el.classList.contains(name), `expected class ${name} on ${el.className}`);
}

export function primaryButton() {
  const clicks = [];
  const el = PanPan.PrimaryButton({ onClick: () => clicks.push(1), children: 'Add food' });
  root(el, 'button', 'pp-button pp-press pp-shine pp-fit button-label');
  equal(el.getAttribute('type'), 'button');
  equal(el.textContent, 'Add food');
  el.click();
  equal(clicks.length, 1, 'onClick runs');
  assert(PanPan.PrimaryButton({ pressed: true, children: 'x' }).classList.contains('is-pressed'), 'pressed adds is-pressed');
  assert(PanPan.PrimaryButton({ disabled: true, children: 'x' }).disabled, 'disabled passes through');
}

export function titlePill() {
  const el = PanPan.TitlePill({ children: 'Fridge' });
  root(el, 'div', 'pp-title-row');
  root(el.firstChild, 'h1', 'pp-title-heading');
  const pill = el.querySelector('button');
  root(pill, 'button', 'pp-title pp-press pp-shine pp-fit title');
  equal(el.textContent, 'Fridge');
  equal(pill.hasAttribute('data-pp-home'), true, 'a tap goes Home');
  let taps = 0;
  const own = PanPan.TitlePill({ children: 'New recipe', onClick: () => { taps += 1; } }).querySelector('button');
  own.click();
  deepEqual([own.hasAttribute('data-pp-home'), taps], [false, 1], 'unless its screen handles the tap');
}

export function backButton() {
  const el = PanPan.BackButton({});
  root(el, 'button', 'pp-back pp-press pp-shine');
  equal(el.getAttribute('aria-label'), 'Back');
  root(el.querySelector('img'), 'img', 'pp-emoji');
}

export function panel() {
  const el = PanPan.Panel({ heading: 'Key ingredients', children: 'Body' });
  root(el, 'section', 'pp-panel pp-shine');
  root(el.querySelector('h2'), 'h2', 'pp-panel-heading section-heading');
  equal(PanPan.Panel({ children: 'x' }).querySelector('h2'), null, 'no heading without props.heading');
}

export function emojiTile() {
  const plain = PanPan.EmojiTile({ name: 'carrot' });
  root(plain, 'button', 'pp-tile');
  equal(plain.getAttribute('aria-pressed'), 'false');
  equal(plain.getAttribute('aria-label'), 'carrot');
  const off = PanPan.EmojiTile({ name: 'lettuce', label: 'Lettuce', state: 'going-off', count: 3 });
  assert(off.classList.contains('is-going-off'), 'going off');
  equal(off.getAttribute('aria-label'), 'Lettuce, 3 of them, going off');
  equal(off.querySelector('.pp-tile-warning').textContent, '!');
  equal(off.querySelector('.pp-tile-count').textContent, '×3');
  const picked = PanPan.EmojiTile({ name: 'tomato', state: 'selected', label: 'Tomato' });
  assert(picked.classList.contains('is-selected'), 'selected');
  equal(picked.getAttribute('aria-pressed'), 'true');
  equal(picked.querySelector('.pp-tile-label .pp-bubble').textContent, 'Tomato');
  assert(picked.querySelector('.pp-tile-check'), 'selected shows the tick');
  assert(PanPan.EmojiTile({ name: 'cheese', state: 'dragging' }).classList.contains('is-dragging'), 'dragging');
}

export function nameLabel() {
  const el = PanPan.NameLabel({ children: 'Tomato' });
  root(el, 'span', 'pp-bubble pp-fit caption');
  assert(PanPan.NameLabel({ direction: 'up', children: 'x' }).classList.contains('is-up'), 'up adds is-up');
}

export function listRow() {
  const el = PanPan.ListRow({ emoji: 'milk', defaultChecked: true, children: 'Milk' });
  root(el, 'label', 'pp-row');
  const box = el.querySelector('input');
  equal(box.type, 'checkbox');
  equal(box.checked, true, 'defaultChecked ticks it');
  equal(el.querySelector('.pp-row-name').textContent, 'Milk');
  equal(el.querySelector('.pp-check svg path').namespaceURI, 'http://www.w3.org/2000/svg', 'the tick is real SVG');
  const more = [];
  const stepper = PanPan.ListRow({ emoji: 'eggs', qty: 1, onMore: () => more.push(1), onLess: () => {}, children: 'Eggs' });
  const [less, plus] = stepper.querySelectorAll('.pp-step-btn');
  equal(less.disabled, true, 'cannot go below 1');
  plus.click();
  equal(more.length, 1, 'onMore runs');
  equal(stepper.querySelector('.pp-step-val').textContent, '×1');
}

export function textInput() {
  const el = PanPan.TextInput({ placeholder: 'Add a food', defaultValue: 'Bananas' });
  root(el, 'input', 'pp-input body');
  equal(el.value, 'Bananas');
  equal(el.placeholder, 'Add a food');
  assert(PanPan.TextInput({ focused: true }).classList.contains('is-focus'), 'focused adds is-focus');
}

export function recipeCard() {
  const el = PanPan.RecipeCard({ name: 'Cheesy omelette', ingredients: ['eggs', 'cheese'] });
  root(el, 'button', 'pp-panel pp-press pp-shine pp-recipe');
  equal(el.querySelector('.pp-recipe-name').textContent, 'Cheesy omelette');
  equal(el.querySelectorAll('.pp-recipe-emojis img').length, 2);
}

export function shelfHoldsFiveTilesAtMost() {
  const tiles = ['milk', 'eggs', 'cheese', 'butter', 'juice', 'bread'].map((name) => PanPan.EmojiTile({ name }));
  const el = PanPan.Shelf({ children: tiles });
  root(el, 'div', 'pp-shelf');
  equal(el.querySelector('.pp-shelf-items').children.length, 5);
  assert(el.querySelector('.pp-plank'), 'has a plank');
}

export function emoji() {
  const el = PanPan.Emoji({ name: 'tomato', size: 64 });
  root(el, 'img', 'pp-emoji');
  assert(el.getAttribute('src').startsWith('data:image/svg+xml,'), 'a data: URL');
  equal(el.getAttribute('width'), '64');
  equal(el.getAttribute('alt'), 'tomato');
  equal(el.getAttribute('draggable'), 'false');
  equal(PanPan.Emoji({ name: 'tomato', alt: '' }).getAttribute('alt'), '', 'alt can be empty');
  equal(PanPan.Emoji({ code: '1f345' }).getAttribute('src'), el.getAttribute('src'), 'a code gives the same drawing');
}

export function emojiSource() {
  assert(PanPan.foodSvg('tomato').startsWith('<svg'), 'foodSvg returns a complete SVG');
  PanPan.setEmojiSource((code) => 'art/' + code + '.png');
  try {
    equal(PanPan.Emoji({ name: 'tomato' }).getAttribute('src'), 'art/1f345.png', 'the new source draws the icon');
    equal(PanPan.Emoji({ code: '1f345' }).getAttribute('src'), 'art/1f345.png', 'a code goes through it too');
  } finally {
    PanPan.setEmojiSource();
  }
  assert(PanPan.Emoji({ name: 'tomato' }).getAttribute('src').startsWith('data:'), 'with no argument it goes back to the drawings');
}

export function plate() {
  const el = PanPan.Plate({ tf: 'scale(1.1)' });
  root(el, 'div', 'pp-plate');
  equal(el.getAttribute('role'), 'img');
  equal(el.getAttribute('aria-label'), 'Plate');
  assert(el.querySelector('.pp-plate-rim') && el.querySelector('.pp-plate-well'), 'rim and well');
}

export function bin() {
  const el = PanPan.Bin({ lidTf: 'rotate(-30deg)', openOp: 1 });
  root(el, 'div', 'pp-bin');
  equal(el.getAttribute('aria-label'), 'Bin');
  equal(el.querySelector('.pp-bin-body').children.length, 3);
  assert(el.querySelector('.pp-bin-lid .pp-bin-handle'), 'lid with handle');
}

export function pickBar() {
  const cooked = [];
  const el = PanPan.PickBar({ label: 'Picked', icons: [{ name: 'eggs', aria: 'Unpick eggs', rm: () => {} }], n: 1, cookAria: 'Cook with 1 food', onCook: () => cooked.push(1) });
  root(el, 'div', 'pp-pickbar');
  equal(el.getAttribute('role'), 'group');
  equal(el.querySelectorAll('.pp-pickbar-icon').length, 1);
  equal(el.querySelector('.pp-badge').textContent, '1');
  el.querySelector('.pp-pickbar-cook').click();
  equal(cooked.length, 1, 'onCook runs');
}

export function stepTimer() {
  const idle = PanPan.StepTimer({ time: '5:00', label: 'Timer for step 1' });
  root(idle, 'div', 'pp-timer is-idle');
  equal(idle.getAttribute('role'), 'timer');
  equal(idle.querySelectorAll('.pp-timer-btn').length, 1, 'idle: start only');
  assert(idle.querySelector('.pp-timer-btn').classList.contains('is-go'), 'start is the go button');
  const running = PanPan.StepTimer({ state: 'running', time: '4:10', pct: 40, mock: true, label: 't' });
  equal(running.querySelectorAll('.pp-timer-btn').length, 2, 'running: pause and cancel');
  equal(running.querySelector('.pp-timer-bar > span').style.width, '40%');
  assert(running.querySelector('.pp-mock'), 'mock pill');
  const done = PanPan.StepTimer({ state: 'done', time: '0:00', label: 't' });
  equal(done.querySelector('.pp-timer-btn').getAttribute('aria-label'), 'Clear the timer');
}
