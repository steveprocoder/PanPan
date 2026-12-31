/* Helper, not on class diagram · tests for the Receipt summary screen on a page (they need one): the rows, amber lines and fixing, the steppers, adding missed food, Confirm shop, the receipt photo, and an old receipt */
import { ReceiptReviewView } from '../views/ReceiptReviewView.js';
import { ReceiptController } from '../controllers/ReceiptController.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { h } from '../../../../../core/dom.js';
import { emptyTheAppsList } from './no-list.js';
import { assert, equal } from '../../../../../tools/assert.js';

const settle = (ms = 40) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** A receipt from the first mock scan (milk, an unsure bread, eggs, a bag), open on the review screen in a phone; or a seed receipt */
async function inReview(test, { receiptId = null, reduced = true } = {}) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': reduced ? 'reduced' : null });
  document.body.append(phone);
  await emptyTheAppsList();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new ReceiptController({ repository, learned: new Map() });
  const view = new ReceiptReviewView(controller);
  controller.attach(view);
  phone.append(view.render());
  try {
    const id = receiptId ?? (await controller.captureReceipt('mock:receipt/0')).receiptId;
    await controller.enter({ screen: 'review', receiptId: id });
    await test({ view, el: view.el, controller, repository, rows: () => [...view.el.querySelectorAll('.pp-r-row')] });
  } finally {
    controller.leave();
    view.destroy();
    phone.remove();
  }
}
const rowOf = (el, text) => [...el.querySelectorAll('.pp-r-row')].find((r) => r.textContent.includes(text));
const type = (input, text) => {
  input.value = text;
  input.dispatchEvent(new Event('input'));
};
const key = (input, name) => input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

export async function theCardShowsTheDateTheMockBadgeTheCountAndEveryRow() {
  await inReview(async ({ el, rows }) => {
    equal(el.querySelector('.pp-screen-title').textContent, 'Today');
    assert(!el.querySelector('.pp-receipt-head .pp-mock').hidden, 'the Mock badge');
    equal(el.querySelector('.pp-receipt-head .caption').textContent, '4 items');
    equal(rows().length, 4, 'milk, bread, eggs and the bag');
    const milk = rowOf(el, 'Milk');
    assert(milk.querySelector('.pp-row-tag').textContent.includes('~') && milk.querySelector('.pp-row-tag').textContent.includes('kcal'), 'the ~kcal tag');
    assert(milk.querySelector('.pp-receipt-date'), 'a proposed date');
    assert(milk.querySelector(':scope > .pp-qty .pp-step-val').textContent === '1 l', 'the amount');
    const bag = rowOf(el, 'Carrier bag');
    assert(bag.classList.contains('is-nonfood'), 'the bag is greyed');
    equal(bag.querySelector('.pp-step-btn'), null, 'with no stepper');
    equal(bag.querySelector('.pp-receipt-date'), null, 'and no date');
    assert(el.querySelector('.pp-receipt-total').textContent.includes('£'), 'the total bar');
    equal(el.querySelector('.pp-receipt-actions').textContent, 'Confirm shopReceipt photo');
  });
}

export async function anUnsureLineIsAmberWithAQuestionMarkToFixIt() {
  await inReview(async ({ el }) => {
    const bread = rowOf(el, 'Bread');
    assert(bread.classList.contains('is-low'), 'amber');
    const fix = bread.querySelector('.pp-r-fix');
    assert(fix && fix.querySelector('.pp-r-q').textContent === '?', 'the ? button');
    assert(fix.getAttribute('aria-label').includes('Not sure this is Bread'));
    assert(!rowOf(el, 'Milk').classList.contains('is-low'), 'a sure line is not amber');
    equal(el.querySelectorAll('.pp-r-row.is-low').length, 1);
  });
}

export async function tappingTheQuestionMarkFillsTheSearchAndPickingAFoodFixesTheLine() {
  await inReview(async ({ el }) => {
    const input = el.querySelector('.pp-receipt-input');
    equal(el.querySelector('.pp-receipt-fixing').hidden, true, 'not fixing yet');
    rowOf(el, 'Bread').querySelector('.pp-r-fix').click();
    await settle();
    equal(el.querySelector('.pp-receipt-fixing').hidden, false);
    assert(el.querySelector('.pp-receipt-fixing').textContent.includes('Which food is “BRD”?'), 'asks which food the printed name is');
    equal(input.value, 'Bread', "the scan's best guess");
    equal(input.placeholder, 'Which food is it?');
    const first = el.querySelector('.pp-suggest');
    assert(first && first.classList.contains('is-top'), 'suggestions, the best one bold');
    first.click();
    await settle();
    equal(el.querySelectorAll('.pp-r-row.is-low').length, 0, 'no longer amber');
    equal(el.querySelector('.pp-receipt-fixing').hidden, true, 'fixing is over');
    equal(input.value, '', 'the search is clear');
    equal(input.placeholder, 'Add something missing');
  });
}

export async function theCrossAndEscapeStopFixing() {
  await inReview(async ({ el }) => {
    const input = el.querySelector('.pp-receipt-input');
    rowOf(el, 'Bread').querySelector('.pp-r-fix').click();
    await settle();
    el.querySelector('.pp-receipt-fixing .pp-confirm-btn').click();
    await settle();
    equal(el.querySelector('.pp-receipt-fixing').hidden, true, 'the cross stops it');
    equal(input.value, '');
    assert(rowOf(el, 'Bread').classList.contains('is-low'), 'the line is still unsure');
    rowOf(el, 'Bread').querySelector('.pp-r-fix').click();
    await settle();
    key(input, 'Escape');
    await settle();
    equal(el.querySelector('.pp-receipt-fixing').hidden, true, 'Escape stops it too');
  });
}

export async function enterWhileFixingTakesTheTopSuggestion() {
  await inReview(async ({ el }) => {
    const input = el.querySelector('.pp-receipt-input');
    rowOf(el, 'Bread').querySelector('.pp-r-fix').click();
    await settle();
    key(input, 'Enter');
    await settle();
    equal(el.querySelectorAll('.pp-r-row.is-low').length, 0, 'fixed with Enter');
  });
}

export async function theAmountStepperChangesTheAmountAndStopsAtItsLimits() {
  await inReview(async ({ el }) => {
    const value = () => rowOf(el, 'Milk').querySelector(':scope > .pp-qty .pp-step-val').textContent;
    const buttons = () => rowOf(el, 'Milk').querySelectorAll(':scope > .pp-qty .pp-step-btn');
    equal(value(), '1 l');
    assert(buttons()[0].disabled, 'a pack is the least');
    buttons()[1].focus();
    buttons()[1].click();
    await settle();
    equal(value(), '2 l');
    assert(!buttons()[0].disabled, 'now it can go down');
    equal(document.activeElement.getAttribute('aria-label'), 'One more', 'the focus stays on the + you tapped');
    for (let i = 0; i < 60; i += 1) {
      buttons()[1].disabled || buttons()[1].click();
      await settle(5);
    }
    equal(value(), '50 l', '50 packs at most');
    assert(buttons()[1].disabled, 'the + is off at the top');
  });
}

export async function theDateStepperGoesADayEitherWayButNotBeforeToday() {
  await inReview(async ({ el }) => {
    const chip = () => rowOf(el, 'Milk').querySelector('.pp-receipt-date');
    const [sooner, later] = chip().querySelectorAll('.pp-step-btn');
    const first = chip().querySelector('.pp-step-val').textContent;
    later.click();
    await settle();
    assert(chip().querySelector('.pp-step-val').textContent !== first, 'a day later');
    chip().querySelectorAll('.pp-step-btn')[0].click();
    await settle();
    equal(chip().querySelector('.pp-step-val').textContent, first, 'and back');
    for (let i = 0; i < 40; i += 1) {
      const now = chip().querySelectorAll('.pp-step-btn')[0];
      if (!now.disabled) now.click();
      await settle(5);
    }
    equal(chip().querySelector('.pp-step-val').textContent, 'Today', 'never before today');
    assert(chip().querySelectorAll('.pp-step-btn')[0].disabled, 'the - is off');
    assert(sooner && later);
  });
}

export async function missedFoodIsAddedFromTheSearchAndTypedTextBecomesAGreyedNote() {
  await inReview(async ({ el, rows }) => {
    const input = el.querySelector('.pp-receipt-input');
    type(input, 'rice');
    const top = el.querySelector('.pp-suggest');
    assert(top, 'suggestions for what is typed');
    assert(el.querySelectorAll('.pp-suggest').length <= 5, 'the best 4, and maybe the typed words');
    key(input, 'Enter');
    await settle();
    equal(rows().length, 5, 'Enter added the top suggestion');
    equal(input.value, '', 'and cleared the search');
    type(input, 'fairy lights');
    assert(el.querySelector('.pp-suggest.is-typed'), 'no food matches: the typed words are offered');
    key(input, 'Enter');
    await settle();
    equal(rows().length, 6);
    assert(rows().at(-1).classList.contains('is-nonfood'), 'a greyed note');
    assert(rows().at(-1).textContent.includes('Fairy lights'));
    type(input, 'zz');
    key(input, 'Escape');
    equal(input.value, '', 'Escape clears what was typed');
  });
}

export async function confirmShopBecomesInYourKitchenAndRemovesDatesAndAmber() {
  await inReview(async ({ el, repository }) => {
    const before = (await repository.loadInventory()).getActiveBatches().length;
    const confirm = el.querySelector('.pp-receipt-actions .pp-button');
    assert(confirm.textContent.includes('Confirm shop'));
    confirm.click();
    await settle(150);
    const done = el.querySelector('.pp-receipt-done');
    assert(done && done.textContent.includes('In your kitchen'), 'the dashed status');
    assert(done.classList.contains('is-new'), 'with the pop');
    equal(done.getAttribute('role'), 'status');
    equal(el.querySelectorAll('.pp-receipt-date').length, 0, 'no dates');
    equal(el.querySelectorAll('.pp-r-row.is-low').length, 0, 'no amber');
    assert(!el.textContent.includes('Confirm shop'), 'no Confirm button');
    assert((await repository.loadInventory()).getActiveBatches().length >= before + 3, 'the food is in the kitchen');
  });
}

export async function theReceiptPhotoOpensAndAnyTapClosesIt() {
  await inReview(async ({ el }) => {
    const open = [...el.querySelectorAll('.pp-receipt-actions .pp-button')].find((b) => b.textContent.includes('Receipt photo'));
    open.click();
    const photo = el.querySelector('.pp-receipt-photo');
    assert(photo, 'the scrim');
    assert(photo.hasAttribute('data-pp-popup'), 'marked as a pop-up');
    const paper = photo.querySelector('.pp-receipt-paper');
    assert(paper.textContent.includes('RECEIPT') && paper.textContent.includes('TOTAL'), 'RECEIPT and TOTAL');
    assert(/\d\d\/\d\d\/\d{4}/.test(paper.querySelector('.pp-receipt-stamp').textContent), 'the date stamp');
    const lines = [...paper.querySelectorAll('.pp-receipt-line')].map((l) => l.textContent);
    assert(lines.some((t) => t.startsWith('MILK') && t.endsWith('1L')), 'each line: printed name and amount');
    assert(lines.some((t) => t.startsWith('BRD')), 'as printed, garbled and all');
    assert(lines.some((t) => t.startsWith('CARRIER BAG')));
    photo.click();
    await settle();
    equal(el.querySelector('.pp-receipt-photo'), null, 'a tap closes it (no motion: at once)');
    open.click();
    key(el.querySelector('.pp-receipt-photo'), 'Escape');
    await settle();
    equal(el.querySelector('.pp-receipt-photo'), null, 'Escape too');
  });
}

export async function theReceiptPhotoFliesOutWhenMotionIsNotReduced() {
  await inReview(async ({ el }) => {
    [...el.querySelectorAll('.pp-receipt-actions .pp-button')].find((b) => b.textContent.includes('Receipt photo')).click();
    const photo = el.querySelector('.pp-receipt-photo');
    photo.click();
    assert(photo.classList.contains('is-closing'), 'it flies out first');
    await settle(400);
    equal(el.querySelector('.pp-receipt-photo'), null, 'then it is gone');
  }, { reduced: false });
}

export async function anOldReceiptOpensConfirmedWithNoDatesNoAmberAndNoConfirm() {
  await inReview(async ({ el, rows }) => {
    assert(el.querySelector('.pp-receipt-done'), 'In your kitchen');
    equal(el.querySelector('.pp-receipt-done.is-new'), null, 'no pop on opening');
    equal(el.querySelectorAll('.pp-receipt-date').length, 0);
    equal(el.querySelectorAll('.pp-r-row.is-low').length, 0);
    assert(!el.textContent.includes('Confirm shop'));
    equal(rows().length, 10, 'the nine foods and the bag for life');
    equal(el.querySelectorAll('.pp-r-row .pp-step-btn').length, 0, 'amounts are changed in the kitchen now');
    equal(el.querySelector('.pp-receipt-search').hidden, true);
    assert(rowOf(el, 'Bag for life').classList.contains('is-nonfood'));
    equal(el.querySelector('.pp-receipt-head .caption').textContent, '10 items');
  }, { receiptId: 'rcpt-1' });
}
