/* Helper, not on class diagram · camera access shared by every scanner's scan view: start the preview, take a picture, stop. The real camera (getUserMedia, a file picker as the fallback), or the mock while the engine in use (OCR_ENGINE in ocr-config.js) is 'mock' */
import { h } from '../../../core/dom.js';
import { OCR_ENGINE } from './engines/ocr-config.js';
import { keepPhoto } from './engines/image-source.js';

/** Pictures taken so far this session, by kind, so the mock receipts and foods play in turn across visits to the scan screen */
const taken = { receipt: 0, food: 0 };
/** The back camera, as sharp as the phone gives */
const VIDEO = { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } };
/** The user (or the browser's policy) said no: the scan view offers adding food by hand */
const DENIED = new Set(['NotAllowedError', 'SecurityError']);
/** Media fills the feed under the frame (inline until the team adds .pp-scan-video etc. to the stylesheet) */
const FILL = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';

/**
 * mode, after start():
 *   'live'    the camera's video; capture() grabs a frame
 *   'upload'  no camera (none on the device, busy, or not HTTPS): a "Choose a photo" button; capture() uses the chosen
 *             photo, or opens the picker (which on a phone offers the camera)
 *   'mock'    as before: a placeholder feed and paths MockEngine understands ('mock:receipt/<n>', 'mock:label/<itemId>', 'mock:food/<n>')
 * A real picture's path is a blob: URL, which the real engines read.
 *
 * The page address can steer it, to try the exits:
 *   ?camera=denied   start() fails with permissionDenied (mock and real)
 *   ?camera=upload   the real camera uses the file picker even when there is a camera
 *   ?scan=blurry     the mock takes a picture too blurry to read
 *   ?scan=nofood     the mock takes a receipt with no food on it
 *
 * new CameraCapture({ kind, target, hint, search })
 *   kind     'receipt', 'label' or 'food'
 *   target   the id of the food a label is scanned for ('label' only)
 *   hint     the line shown under the frame
 *   search   the page address's query, when it isn't the page's own (tests)
 *   mock     use the mock camera (default: OCR_ENGINE is 'mock') (tests)
 *   media    navigator.mediaDevices (tests)
 */
export class CameraCapture {
  permissionDenied = false;
  mode = null;
  #kind;
  #target;
  #hint;
  #query;
  #mock;
  #media;
  #shown = [];
  #stream = null;
  #video = null;
  #input = null;
  #preview = null;
  #picked = null;

  constructor({ kind = 'receipt', target = null, hint = '', search = globalThis.location?.search ?? '',
    mock = OCR_ENGINE === 'mock', media = globalThis.navigator?.mediaDevices } = {}) {
    this.#kind = kind;
    this.#target = target;
    this.#hint = hint;
    this.#query = new URLSearchParams(search);
    this.#mock = mock;
    this.#media = media;
  }

  /** Show the feed in container, with the frame's four corner marks and the hint. Resolves false, drawing nothing, when the camera is denied. */
  async start(container) {
    this.stop();
    this.permissionDenied = this.#query.get('camera') === 'denied';
    if (this.permissionDenied) return false;
    if (this.#mock) {
      this.mode = 'mock';
      this.#show(container, h('div', { class: 'pp-scan-label' }, 'camera feed'));
      return true;
    }
    if (this.#query.get('camera') !== 'upload' && this.#media?.getUserMedia) {
      try {
        this.#stream = await this.#media.getUserMedia({ video: VIDEO, audio: false });
      } catch (error) {
        if (DENIED.has(error?.name)) {
          this.permissionDenied = true;
          return false;
        }
        // No camera, camera busy or the constraints can't be met: the file picker instead
      }
    }
    if (this.#stream) {
      this.mode = 'live';
      this.#show(container, this.#makeVideo());
      await this.#video.play().catch(() => {});
    } else {
      this.mode = 'upload';
      this.#show(container, ...this.#makeUpload());
    }
    return true;
  }

  /** Take a picture and give its path; '' if none was taken (the picker was closed), which the scanner treats as unreadable. */
  async capture() {
    if (this.#mock) return this.#mockPath();
    try {
      if (this.mode === 'live') return keepPhoto(await this.#grabFrame());
      const file = this.#picked ?? (await this.#pick());
      this.#picked = null;
      this.#showPreview(null);
      return file ? keepPhoto(file) : '';
    } catch {
      return '';
    }
  }

  /** Turn the camera off and take the feed away. */
  stop() {
    for (const track of this.#stream?.getTracks() ?? []) track.stop();
    this.#stream = null;
    if (this.#video) this.#video.srcObject = null;
    for (const el of this.#shown) el.remove();
    this.#shown = [];
    this.#video = this.#input = this.#preview = this.#picked = null;
  }

  #show(container, ...media) {
    this.#shown = [
      ...media,
      h('div', { class: 'pp-scan-frame' }, ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((corner) => h('div', { class: `pp-scan-corner is-${corner}` }))),
      h('div', { class: 'pp-scan-hint' }, h('span', { class: 'caption' }, this.#hint)),
    ];
    container.append(...this.#shown);
  }

  #mockPath() {
    const steer = this.#query.get('scan');
    if (steer === 'blurry') return 'mock:blurry';
    if (steer === 'nofood') return `mock:${this.#kind}/empty`;
    if (this.#kind === 'label') return `mock:label/${this.#target ?? 'none'}`;
    const n = taken[this.#kind] ?? 0;
    taken[this.#kind] = n + 1;
    return `mock:${this.#kind}/${n}`;
  }

  #makeVideo() {
    const video = h('video', { class: 'pp-scan-video', 'aria-label': 'Camera preview' });
    video.style.cssText = FILL;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('playsinline', ''); // iOS Safari: play in the page, not full screen
    video.srcObject = this.#stream;
    this.#video = video;
    return video;
  }

  /** The current video frame at the camera's full resolution, as a JPEG */
  async #grabFrame() {
    const video = this.#video;
    if (!video.videoWidth) {
      await new Promise((resolve) => {
        video.addEventListener('loadeddata', resolve, { once: true });
        setTimeout(resolve, 3000);
      });
    }
    if (!video.videoWidth) throw new Error('The camera has not started');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not take the photo'))), 'image/jpeg', 0.92));
  }

  #makeUpload() {
    const input = h('input', { type: 'file', accept: 'image/*', capture: 'environment' });
    input.hidden = true;
    input.addEventListener('change', () => {
      this.#picked = input.files?.[0] ?? null;
      this.#showPreview(this.#picked);
    });
    const choose = h('button', { type: 'button', class: 'pp-pill-button' }, 'Choose a photo');
    choose.addEventListener('click', () => input.click());
    const place = h('div', { class: 'pp-scan-upload' }, choose);
    place.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;';
    const preview = h('img', { class: 'pp-scan-preview', alt: 'The photo you chose' });
    preview.style.cssText = `${FILL}object-fit:contain;`;
    preview.hidden = true;
    this.#input = input;
    this.#preview = preview;
    return [preview, place, input];
  }

  #showPreview(file) {
    if (!this.#preview) return;
    if (this.#preview.src) URL.revokeObjectURL(this.#preview.src);
    this.#preview.hidden = !file;
    if (file) this.#preview.src = URL.createObjectURL(file);
    else this.#preview.removeAttribute('src');
  }

  /** Open the file picker; resolves with the photo, or null if it was closed */
  #pick() {
    const input = this.#input;
    return new Promise((resolve) => {
      const done = () => {
        input.removeEventListener('change', done);
        input.removeEventListener('cancel', done);
        resolve(input.files?.[0] ?? null);
      };
      input.value = '';
      input.addEventListener('change', done);
      input.addEventListener('cancel', done);
      input.click();
    });
  }
}