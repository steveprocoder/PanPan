/* Helper, not on class diagram · tests for Scan label on a page (they need one): its title and hint by mode, what the shutter takes, and the no-nutrition message */
import { LabelScanView } from '../views/LabelScanView.js';
import { h } from '../../../../../core/dom.js';
import { assert, equal } from '../../../../../tools/assert.js';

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
