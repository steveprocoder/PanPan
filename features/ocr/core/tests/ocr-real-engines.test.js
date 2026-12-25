/* Helper, not on class diagram · tests for the real OCR engines and the real camera (they need a page): the switch, the fallback, the vision engine, the text tidy, the blur score on real pixels, and the camera's exits */
import { check } from '../engines/engine-contract.js';
import { ENGINES } from '../engines/ocr-config.js';
import { FallbackEngine } from '../engines/FallbackEngine.js';
import { VisionEngine } from '../engines/VisionEngine.js';
import { normalizeText } from '../engines/ocr-text.js';
import { keepPhoto } from '../engines/image-source.js';
import { exposureFactor, laplacianVariance, measureQuality, qualityFromGray, sharpnessToQuality, SHARPNESS_AT_HALF } from '../engines/image-quality.js';
import { MIN_READABLE_QUALITY, OCRService } from '../services/OCRService.js';
import { CameraCapture } from '../CameraCapture.js';
import { h } from '../../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const quiet = { log: () => {} };
const fake = (name, readText, more = {}) => ({ name, readText, imageQuality: async () => 0.8, ...more });
const fails = async (promise) => { try { await promise; } catch { return true; } return false; };

// ---- the switch ----
export function everyEngineBuildsAndMeetsTheContract() {
  for (const [name, Engine] of Object.entries(ENGINES)) equal(check(new Engine()).name, name, name);
}

export async function switchingBackToTheMockGivesTheMockEngineAndCamera() {
  const ocr = new OCRService(new ENGINES.mock());
  equal(ocr.engineName, 'mock');
  const path = await new CameraCapture({ kind: 'receipt', mock: true, search: '' }).capture();
  assert(/^mock:receipt\/\d+$/.test(path), 'a mock path');
  assert(ocr.isReadable(await ocr.imageQuality(path)));
  const blurry = await new CameraCapture({ mock: true, search: '?scan=blurry' }).capture();
  equal(ocr.isReadable(await ocr.imageQuality(blurry)), false, 'the mock blurry path still asks for a retake');
}

// ---- fallback ----
export async function theVisionEngineReadsWhenItCan() {
  const engine = new FallbackEngine('vision', [fake('vision', async () => 'MILK 1.15'), fake('tesseract', async () => 'nope')], quiet);
  equal(await engine.readText('x'), 'MILK 1.15');
  equal(engine.lastUsed, 'vision');
}

export async function tesseractTakesOverWhenTheVisionEngineFailsOrIsOffline() {
  const failing = new FallbackEngine('vision', [fake('vision', async () => { throw new Error('500'); }), fake('tesseract', async () => 'BREAD 0.75')], quiet);
  equal(await failing.readText('x'), 'BREAD 0.75');
  equal(failing.lastUsed, 'tesseract');
  let asked = false;
  const offline = new FallbackEngine('vision', [fake('vision', async () => { asked = true; return ''; }, { available: false }), fake('tesseract', async () => 'EGGS')], quiet);
  equal(await offline.readText('x'), 'EGGS');
  equal(asked, false, 'offline, the server is not tried');
}

export async function whenEveryEngineFailsThePictureHasNoText() {
  const engine = new FallbackEngine('vision', [fake('a', async () => { throw new Error(); })], quiet);
  equal(await engine.readText('x'), '');
  equal(engine.lastUsed, null);
}

// ---- vision engine ----
const encode = async () => new Blob(['jpeg']);
const reply = (status, body) => async () => ({ ok: status === 200, status, json: async () => body });

export async function theVisionEnginePostsThePhotoAndTidiesTheText() {
  let sent;
  const fetch = async (url, init) => { sent = { url, init }; return reply(200, { text: '```\r\nTESCO\r\n\r\n  MILK    1.15  \n```' })(); };
  const engine = new VisionEngine({ url: '/api/ocr/read', fetch, encode, online: () => true });
  equal(await engine.readText('blob:x'), 'TESCO\nMILK    1.15');
  equal(sent.url, '/api/ocr/read');
  equal(sent.init.method, 'POST');
  assert(sent.init.body.get('image'), 'the photo is in the form');
}

export async function theVisionEngineThrowsOnAServerErrorNoTextOrATimeout() {
  assert(await fails(new VisionEngine({ url: '/u', fetch: reply(500, {}), encode }).readText('p')), 'a 500');
  assert(await fails(new VisionEngine({ url: '/u', fetch: reply(200, {}), encode }).readText('p')), 'no text');
  const slow = (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
  assert(await fails(new VisionEngine({ url: '/u', fetch: slow, encode, timeoutMs: 10 }).readText('p')), 'too slow');
}

export function theVisionEngineIsUnavailableOfflineOrWithoutARoute() {
  equal(new VisionEngine({ url: '/u', fetch: reply(200, {}), online: () => false }).available, false);
  equal(new VisionEngine({ url: '', fetch: reply(200, {}), online: () => true }).available, false);
}

// ---- text ----
export function theTextIsOnePrintedLinePerLine() {
  equal(normalizeText('  A 1.00 \r\n\n\tB   2.00\r'), 'A 1.00\nB   2.00');
  equal(normalizeText(null), '');
}

export function aMisreadClosingPriceIsMendedAndNothingElse() {
  deepEqual(normalizeText('MILK  I.4S\nBREAD  0,75\nEGGS  E1.90\nOATS  1.20 A\n05.03.26 18:42').split('\n'),
    ['MILK  1.45', 'BREAD  0.75', 'EGGS  £1.90', 'OATS  1.20 A', '05.03.26 18:42']);
  equal(normalizeText('OIL  O.SO'), 'OIL  O.SO', 'no digit at all: left alone');
}

// ---- blur score ----
const SIZE = 128;
function checkerboard() {
  const g = new Uint8ClampedArray(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) g[y * SIZE + x] = ((x >> 2) + (y >> 2)) % 2 ? 230 : 30;
  return g;
}
function boxBlur(src, times) {
  let g = src;
  for (let t = 0; t < times; t++) {
    const out = new Uint8ClampedArray(g.length);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      let sum = 0; let n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const yy = y + dy; const xx = x + dx;
        if (yy >= 0 && yy < SIZE && xx >= 0 && xx < SIZE) { sum += g[yy * SIZE + xx]; n++; }
      }
      out[y * SIZE + x] = sum / n;
    }
    g = out;
  }
  return g;
}

export function theBlurScoreFollowsSharpness() {
  equal(laplacianVariance(new Uint8ClampedArray(SIZE * SIZE).fill(128), SIZE), 0, 'a flat picture');
  equal(sharpnessToQuality(SHARPNESS_AT_HALF), MIN_READABLE_QUALITY, 'SHARPNESS_AT_HALF is the readable limit');
  assert(qualityFromGray(checkerboard(), SIZE, SIZE) >= MIN_READABLE_QUALITY, 'crisp: readable');
  assert(qualityFromGray(boxBlur(checkerboard(), 3), SIZE, SIZE) < MIN_READABLE_QUALITY, 'blurred: retake');
  equal(exposureFactor(128), 1);
  assert(exposureFactor(25) < 0.2 && exposureFactor(248) < 0.2, 'too dark or washed out scores lower');
}

/** A printed receipt drawn on a canvas, kept as a photo; blurred by shrinking it by `blur` and growing it back */
async function receiptPhoto(blur = 1) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 1600 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.fillStyle = '#141414';
  ctx.font = '36px monospace';
  for (let i = 0; i < 30; i++) ctx.fillText('SEMI SKIMMED MILK 2L   1.45', 60, 80 + i * 50);
  let photo = canvas;
  if (blur > 1) {
    const small = Object.assign(document.createElement('canvas'), { width: 1200 / blur, height: 1600 / blur });
    small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
    photo = Object.assign(document.createElement('canvas'), { width: 1200, height: 1600 });
    photo.getContext('2d').drawImage(small, 0, 0, 1200, 1600);
  }
  return keepPhoto(await new Promise((resolve) => photo.toBlob(resolve, 'image/jpeg', 0.92)));
}

export async function aRealPhotoIsScoredOnThePhone() {
  const sharp = await measureQuality(await receiptPhoto());
  const blurred = await measureQuality(await receiptPhoto(10));
  assert(sharp >= MIN_READABLE_QUALITY, `a sharp receipt is readable (${sharp})`);
  assert(blurred < MIN_READABLE_QUALITY, `a blurred one asks for a retake (${blurred})`);
  equal(await measureQuality(''), 0, 'no picture (the picker was closed): 0');
}

// ---- the real camera ----
export async function aDeniedCameraLeadsToManualEntry() {
  const media = { getUserMedia: async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); } };
  const box = h('div');
  const camera = new CameraCapture({ search: '', mock: false, media });
  equal(await camera.start(box), false, 'start fails, so ScanView shows "add your food by hand"');
  equal(camera.permissionDenied, true);
  equal(box.children.length, 0, 'nothing drawn');
  const steered = new CameraCapture({ search: '?camera=denied', mock: false, media: {} });
  equal(await steered.start(box), false, '?camera=denied works for the real camera too');
}

export async function noCameraFallsBackToChoosingAPhoto() {
  const box = h('div');
  const camera = new CameraCapture({ hint: 'Fit it in', search: '', mock: false, media: undefined });
  equal(await camera.start(box), true, 'the shutter stays on');
  equal(camera.mode, 'upload');
  assert(box.textContent.includes('Choose a photo') && box.textContent.includes('Fit it in'), 'the button and the hint');
  assert(box.querySelector('input[type="file"][accept="image/*"]'), 'a file picker for photos');
  equal(box.querySelectorAll('.pp-scan-corner').length, 4);
  const busy = new CameraCapture({ search: '', mock: false, media: { getUserMedia: async () => { throw Object.assign(new Error(), { name: 'NotReadableError' }); } } });
  equal(await busy.start(h('div')), true, 'a busy camera: the picker too');
  equal(busy.mode, 'upload');
  camera.stop();
  equal(box.children.length, 0, 'stop takes it away');
}

export async function aLiveCameraHandsOutAPhotoTheEnginesCanRead() {
  const source = Object.assign(document.createElement('canvas'), { width: 640, height: 480 });
  if (!source.captureStream) return; // this browser can't fake a camera stream
  const ctx = source.getContext('2d');
  const paint = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 480); ctx.fillStyle = '#000'; ctx.font = '28px monospace'; ctx.fillText('MILK 1.45', 40, 60); };
  paint();
  const stream = source.captureStream(10);
  const timer = setInterval(paint, 50);
  const box = h('div');
  const camera = new CameraCapture({ search: '', mock: false, media: { getUserMedia: async () => stream } });
  try {
    equal(await camera.start(box), true);
    equal(camera.mode, 'live');
    assert(box.querySelector('video'), 'the preview');
    const path = await camera.capture();
    assert(path.startsWith('blob:'), 'a blob: path');
    assert((await measureQuality(path)) > 0, 'that the engines can load');
  } finally {
    clearInterval(timer);
    camera.stop();
  }
  equal(stream.getTracks().every((track) => track.readyState === 'ended'), true, 'stop turns the camera off');
}
