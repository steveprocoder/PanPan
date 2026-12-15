/* Helper, not on class diagram · tests for the scan screen, the camera stand-in and Old receipts (they need a page): the Mock badge, the exits (camera denied, blurry, no food), the flash, and a scan leaving the stack as [home, receipts, receipt] */
import { CameraCapture } from '../../../core/CameraCapture.js';
import { ReceiptScanView } from '../views/ReceiptScanView.js';
import { ReceiptHistoryView } from '../views/ReceiptHistoryView.js';
import { ReceiptController } from '../controllers/ReceiptController.js';
import { Receipt } from '../models/Receipt.js';
import { ReceiptLine } from '../models/ReceiptLine.js';
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import scanner from '../scanner.js';
import { assert, equal } from '../../../../../tools/assert.js';

/** A phone in the page, reduced motion unless asked; removed afterwards */
async function inAPhone(test, { reduced = true } = {}) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': reduced ? 'reduced' : null });
  document.body.append(phone);
  try {
    await test(phone);
  } finally {
    phone.remove();
  }
}

function scanScreen(phone) {
  const calls = [];
  const view = new ReceiptScanView({ captureReceipt: async (path) => (calls.push(path), null) });
  phone.append(view.render());
  return { view, calls };
}

const query = (q) => {
  const url = new URL(location.href);
  for (const key of ['camera', 'scan']) url.searchParams.delete(key);
  for (const [key, value] of Object.entries(q)) url.searchParams.set(key, value);
  history.replaceState(null, '', url);
};
const cleanUp = () => query({});

export async function theCameraStandInDrawsTheFeedAndHandsOutPaths() {
  const box = h('div');
  const camera = new CameraCapture({ kind: 'receipt', hint: 'Fit it in', search: '' });
  equal(await camera.start(box), true);
  equal(box.querySelectorAll('.pp-scan-corner').length, 4, 'four corner marks');
  assert(box.textContent.includes('camera feed') && box.textContent.includes('Fit it in'), 'the label and the hint');
  const a = await camera.capture();
  const b = await camera.capture();
  assert(/^mock:receipt\/\d+$/.test(a) && a !== b, 'receipts play in turn');
  camera.stop();
  equal(box.children.length, 0, 'stop takes the feed away');
  equal(await new CameraCapture({ kind: 'label', target: 'item-milk', search: '' }).capture(), 'mock:label/item-milk');
  equal(await new CameraCapture({ kind: 'receipt', search: '?scan=blurry' }).capture(), 'mock:blurry');
  equal(await new CameraCapture({ kind: 'receipt', search: '?scan=nofood' }).capture(), 'mock:receipt/empty');
}

export async function aDeniedCameraSaysSoAndLeavesTheShutterOff() {
  const denied = new CameraCapture({ search: '?camera=denied' });
  equal(await denied.start(h('div')), false);
  equal(denied.permissionDenied, true);
  await inAPhone(async (phone) => {
    query({ camera: 'denied' });
    try {
      const { view } = scanScreen(phone);
      await view.showCameraPreview({ mock: true });
      assert(view.el.querySelector('.pp-scan-message'), 'the message shows');
      assert(view.el.querySelector('.pp-scan-message button'), 'with a button to add food by hand');
      equal(view.el.querySelector('.pp-shutter').disabled, true);
      view.destroy();
    } finally {
      cleanUp();
    }
  });
}

export async function theMockBadgeShowsOnlyForAMockEngine() {
  await inAPhone(async (phone) => {
    const { view } = scanScreen(phone);
    await view.showCameraPreview({ mock: true });
    assert(view.el.querySelector('.pp-mock'), 'the Mock badge');
    equal(view.el.querySelector('.pp-shutter').disabled, false);
    await view.showCameraPreview({ mock: false });
    equal(view.el.querySelector('.pp-mock'), null, 'no badge for a real engine');
    view.destroy();
  });
}

export async function theShutterTakesAPictureAndTheMessagesCome() {
  await inAPhone(async (phone) => {
    const { view, calls } = scanScreen(phone);
    await view.showCameraPreview({ mock: true });
    view.showRetakeMessage();
    assert(view.el.querySelector('.pp-scan-message').textContent.includes('blurry'), 'the retake message');
    equal(view.el.querySelector('.pp-scan-message button'), null, 'you stay and retake: no button');
    view.showNoFoodFoundMessage();
    equal(view.el.querySelectorAll('.pp-scan-message').length, 1, 'one message at a time');
    assert(view.el.querySelector('.pp-scan-message button'), 'no food: add by hand');
    view.el.querySelector('.pp-shutter').click();
    await new Promise((resolve) => setTimeout(resolve, 60));
    equal(calls.length, 1, 'the picture went to the controller');
    assert(calls[0].startsWith('mock:receipt/'));
    equal(view.el.querySelector('.pp-scan-message'), null, 'a new try clears the message');
    equal(view.el.querySelector('.pp-scan-flash'), null, 'no flash with reduced motion');
    view.destroy();
  });
}

export async function theFlashShowsAfterTheShutterUnlessMotionIsReduced() {
  await inAPhone(async (phone) => {
    const { view } = scanScreen(phone);
    await view.showCameraPreview({ mock: true });
    view.el.querySelector('.pp-shutter').click();
    assert(view.el.querySelector('.pp-scan-flash'), 'the milk flash');
    await new Promise((resolve) => setTimeout(resolve, 400));
    equal(view.el.querySelector('.pp-scan-flash'), null, 'and it goes');
    view.destroy();
  }, { reduced: false });
}

export async function oldReceiptsListsADateItemsAndTotalPerRowOrAGentleEmptyMessage() {
  await inAPhone(async (phone) => {
    const view = new ReceiptHistoryView({ openReceipt: async () => null });
    phone.append(view.render());
    const line = (n) => new ReceiptLine({ lineId: `l${n}`, receiptId: 'r1', printedName: 'MILK', foodLine: true });
    const receipt = new Receipt({ receiptId: 'r1', purchaseDate: '2026-03-05', totalPrice: 7.05, status: 'confirmed' });
    receipt.lines = [line(1), line(2)];
    view.showReceipts([receipt]);
    const row = view.el.querySelector('.pp-receipt-row');
    assert(row, 'a row');
    assert(row.textContent.includes('2 items') && row.textContent.includes('£7.05') && row.textContent.includes('›'), 'items, total and the mark');
    view.showEmptyMessage();
    equal(view.el.querySelector('.pp-receipt-row'), null);
    assert(view.el.querySelector('.pp-receipt-empty'), 'the empty message');
    view.destroy();
  });
}

export async function aScanLeavesTheStackAsHomeReceiptsReceipt() {
  await repository.source.loadSeeds?.();
  await inAPhone(async (phone) => {
    router.mount(phone);
    class HomeStub extends View {
      render() {
        this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'home' });
        return this.el;
      }
    }
    if (!router.has('home')) router.register([{ name: 'home', view: HomeStub }]);
    for (const route of scanner.routes) if (!router.has(route.name)) router.register([route]);
    await router.go('home');
    await router.go('scan-receipt');
    assert(router.stack.join() === 'home,scan-receipt', 'the scan is open');
    const scan = phone.querySelector('[data-screen-label="Scan receipt"]');
    assert(scan, 'the scan screen is shown');
    scan.querySelector('.pp-shutter').click();
    for (let i = 0; i < 100 && router.current !== 'receipt'; i += 1) await new Promise((resolve) => setTimeout(resolve, 50));
    equal(router.stack.join(), 'home,receipts,receipt', 'Back from the receipt lands on Old receipts, then home');
    await router.back();
    equal(router.current, 'receipts');
    await router.back();
    equal(router.current, 'home');
  });
}
