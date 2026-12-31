/* Helper, not on class diagram · tests for Scan label on a page (they need one): its title and hint by mode, what the shutter takes, and the no-nutrition message; and Food macros: its order, its chips, a missing value, and the focus */
import { LabelReviewView } from '../views/LabelReviewView.js';
import { LabelScanView } from '../views/LabelScanView.js';
import { h } from '../../../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const settle = (ms = 40) => new Promise((resolve) => { setTimeout(resolve, ms); });

export async function scanLabelChangesItsTitleAndHintByMode() {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const calls = [];
  const view = new LabelScanView({ captureLabel: async (path) => (calls.push(path), null) });
  phone.append(view.render());
  try {
    await view.showCameraPreview({ mock: true, mode: 'label', itemId: 'item-milk' });
    equal(view.el.querySelector('.pp-screen-title').textContent, 'Scan label');
    assert(view.el.querySelector('.pp-scan-hint').textContent.includes('Fit the nutrition label in the frame'));
    view.el.querySelector('.pp-shutter').click();
    await settle(80);
    equal(calls[0], 'mock:label/item-milk', 'a label is scanned for the food');
    await view.showCameraPreview({ mock: true, mode: 'food' });
    equal(view.el.querySelector('.pp-screen-title').textContent, 'Scan food');
    assert(view.el.querySelector('.pp-scan-hint').textContent.includes('food’s nutrition label'));
    view.el.querySelector('.pp-shutter').click();
    await settle(80);
    assert(/^mock:food\/\d+$/.test(calls[1]), 'a food is scanned in turn');
    view.showNoNutritionFoundMessage();
    assert(view.el.querySelector('.pp-scan-message').textContent.includes('No nutrition label'));
    equal(view.el.querySelector('.pp-scan-message button'), null, 'you stay to try again');
  } finally {
    view.destroy();
    phone.remove();
  }
}

export async function foodMacrosIsInTheOrderOfTheDesign() {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const view = new LabelReviewView({});
  phone.append(view.render());
  const did = [];
  const actions = { portion: (by) => did.push(['portion', by]), value: (field, by) => { did.push([field, by]); draw(); }, reset: () => did.push('reset'), scan: () => did.push('scan'), save: () => did.push('save') };
  const rows = [['energyKcal', 'Calories', '248 kcal'], ['proteinGrams', 'Protein', '46.5 g'], ['carbohydrateGrams', 'Carbs', '0 g'], ['fatGrams', 'Fat', '– g']]
    .map(([field, label, text]) => ({ field, label, text, canLess: field !== 'carbohydrateGrams' }));
  const draw = (more) => view.showValues(null, { icon: 'chicken', name: 'Chicken, breast', sub: 'Assumed from the food database, per portion. Change them or scan the label', mock: false, fromLabel: false, rows, actions, ...more });
  const shows = (selector) => !phone.querySelector(selector).hidden; // screens.css hides them, and this page doesn't load it
  try {
    draw();
    view.showServingSize(150, { text: '×1 · 150 g', canLess: true, canMore: false });
    view.highlightMissingValues([]);
    equal(phone.querySelector('.pp-screen-title').textContent, 'Food macros');
    deepEqual([...phone.querySelectorAll('.pp-step-row')].map((row) => [row.getAttribute('aria-label'), row.querySelector('.pp-step-label').textContent, row.querySelector('.pp-step-val').textContent]),
      [['Portion size', 'Portion', '×1 · 150 g'], ['Calories', 'Calories', '248 kcal'], ['Protein', 'Protein', '46.5 g'], ['Carbs', 'Carbs', '0 g'], ['Fat', 'Fat', '– g']]);
    deepEqual([...phone.querySelectorAll('.pp-step-btn')].slice(0, 4).map((b) => [b.getAttribute('aria-label'), b.disabled]),
      [['Smaller portion', false], ['Bigger portion', true], ['Calories down', false], ['Calories up', false]]);
    deepEqual([shows('.pp-mock'), shows('.pp-from-label'), shows('.pp-warn')], [false, false, false]);
    draw({ mock: true, fromLabel: true });
    view.highlightMissingValues(['fatPer100g']);
    deepEqual([shows('.pp-mock'), shows('.pp-from-label'), shows('.pp-warn')], [true, true, true]);
    const up = phone.querySelector('[aria-label="Protein up"]');
    up.focus();
    up.click();
    equal(document.activeElement.getAttribute('aria-label'), 'Protein up', 'the focus stays');
    for (const label of ['Use database values', 'Scan label', 'Save']) [...phone.querySelectorAll('button')].find((b) => b.textContent === label).click();
    deepEqual(did, [['proteinGrams', 1], 'reset', 'scan', 'save']);
  } finally {
    view.destroy();
    phone.remove();
  }
}
