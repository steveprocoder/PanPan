/* Helper, not on class diagram · keeps the phone's screen on while a cooking timer runs */

let wanted = false;
let lock = null;

/** On or off. A phone that can't, or is low on battery, just goes to sleep as usual */
export async function keepAwake(on) {
  wanted = on;
  if (on) await hold();
  else await letGo();
}

async function hold() {
  if (!wanted || lock || document.hidden || !navigator.wakeLock) return;
  const next = await navigator.wakeLock.request('screen').catch(() => null);
  if (!next) return;
  if (lock) await next.release();
  else {
    lock = next;
    next.addEventListener('release', () => { if (lock === next) lock = null; });
  }
  if (!wanted) await letGo(); // it was turned off while the phone answered
}

async function letGo() {
  const held = lock;
  lock = null;
  await held?.release();
}

// The phone lets go of it when another app is opened
globalThis.document?.addEventListener('visibilitychange', hold);
