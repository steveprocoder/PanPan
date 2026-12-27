/* Helper, not on class diagram · installing PanPan as an app on the phone: which phone this is, the browser's own install offer (Android), and remembering that the suggestion was closed */

const CLOSED_KEY = 'panpan-install-closed';

/** Chrome's offer to install, kept until the person taps Install. It can come at any moment, so this listens from the start */
let offer = null;
let onOffer = null;
globalThis.addEventListener?.('beforeinstallprompt', (event) => {
  event.preventDefault(); // PanPan's own pop-up asks instead
  offer = event;
  onOffer?.();
});
globalThis.addEventListener?.('appinstalled', () => close());

/** 'ios', 'android', or null on a computer. An iPad says it is a Mac, but has a touch screen */
export function phoneKind({ userAgent = '', maxTouchPoints = 0 } = globalThis.navigator ?? {}) {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  return /Android/.test(userAgent) ? 'android' : null;
}

/** Opened from its icon already */
export function isInstalled() {
  return Boolean(globalThis.navigator?.standalone || globalThis.matchMedia?.('(display-mode: standalone)').matches);
}

export function wasClosed() {
  try {
    return localStorage.getItem(CLOSED_KEY) === 'yes';
  } catch {
    return false; // the browser keeps nothing for this page
  }
}

export function close() {
  try {
    localStorage.setItem(CLOSED_KEY, 'yes');
  } catch { /* it will be suggested again next time */ }
}

export const canInstall = () => offer !== null;

/** Tell me when the browser offers to install */
export function whenOffered(listener) {
  onOffer = listener;
}

/** Show the browser's own install question. True when the person said yes. An offer works once */
export async function install() {
  const asked = offer;
  offer = null;
  await asked.prompt();
  return (await asked.userChoice).outcome === 'accepted';
}
