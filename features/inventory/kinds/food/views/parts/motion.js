/* Helper, not on class diagram · for the kitchen's doors: is motion reduced, and how long is a big move (--duration-move) */

/** True when the phone or the system asks for less motion */
export function motionReduced(el) {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return Boolean(el?.closest('[data-motion="reduced"]'));
}

/** Wait while a door swings: --duration-move in ms (320 if the CSS can't be read), or no time at all when motion is reduced */
export function doorSwing(el) {
  if (motionReduced(el)) return Promise.resolve();
  const value = getComputedStyle(el).getPropertyValue('--duration-move').trim();
  const n = parseFloat(value);
  const ms = !Number.isFinite(n) ? 320 : value.endsWith('ms') ? n : value.endsWith('s') ? n * 1000 : n;
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}
