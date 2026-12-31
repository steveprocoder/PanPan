/* Helper, not on class diagram · what the components share: .pp-fit shrinking, tap-away closing for pop-ups, and the small prop helpers cx() and omit(); ported from the prototype's ds/bundle.js */

/*
 * startBehaviours() runs once, when components/index.js is first imported in a page (never in Node, where there is no page).
 *
 * Fit to one line: any .pp-fit element keeps its text on one line and shrinks it to fit, down to --fit-min-scale.
 *   Title pills (.pp-title) that still don't fit at the smallest size wrap onto two lines (.is-wrapped) instead.
 *   It re-fits whenever the page changes (MutationObserver), resizes, or the font finishes loading.
 *
 * Tap away: mark a pop-up's outer element data-pp-popup and its close control data-pp-dismiss.
 *   A press anywhere outside the pop-up presses that close control, so each pop-up keeps its own close logic.
 *   Pop-ups with no visible close button still need one: use a visually hidden button with data-pp-dismiss.
 */

/** Join the class names that are set: cx('pp-button', pressed && 'is-pressed') */
export function cx(...names) {
  return names.filter(Boolean).join(' ');
}

/** A copy of props without the named keys. */
export function omit(props, keys) {
  const out = {};
  for (const key of Object.keys(props ?? {})) if (!keys.includes(key)) out[key] = props[key];
  return out;
}

/* ---- Fit to one line ---- */
function fitMinScale() {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fit-min-scale'));
  return v > 0 && v <= 1 ? v : 0.5;
}

function stopsWalk(cs) {
  return cs.position === 'absolute' || cs.position === 'fixed' || cs.overflowX !== 'visible';
}

/** Share of the element's width that does not fit: in itself, inside its padding, or in the nearest ancestors that hold it */
function overflowShare(el) {
  let worst = 0;
  if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) worst = 1 - el.clientWidth / el.scrollWidth;
  const r = el.getBoundingClientRect();
  if (!r.width) return worst;
  // Text that has run into its own padding: a long label in a button would touch the edges
  const inside = getComputedStyle(el);
  const room = el.clientWidth - parseFloat(inside.paddingLeft) - parseFloat(inside.paddingRight);
  const text = document.createRange();
  text.selectNodeContents(el);
  const wide = text.getBoundingClientRect().width / (el.offsetWidth ? r.width / el.offsetWidth : 1);
  if (room > 0 && wide > room + 1) worst = Math.max(worst, 1 - room / wide);
  let node = el;
  let depth = 0;
  while (node.parentElement && depth < 12 && !stopsWalk(getComputedStyle(node))) {
    node = node.parentElement;
    depth += 1;
    const s = getComputedStyle(node);
    // Wrappers with no box of their own (display: contents) hold nothing to measure against
    if (s.display === 'contents' || !node.getClientRects().length) continue;
    const a = node.getBoundingClientRect();
    const k = node.offsetWidth ? a.width / node.offsetWidth : 1;
    const left = a.left + (parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft)) * k;
    const right = a.right - (parseFloat(s.borderRightWidth) + parseFloat(s.paddingRight)) * k;
    const over = Math.max(0, left - r.left) + Math.max(0, r.right - right);
    if (over > 1) worst = Math.max(worst, over / r.width);
  }
  return worst;
}

function shrink(el, k, minK) {
  for (let i = 0; i < 6; i += 1) {
    const over = overflowShare(el);
    if (over <= 0.002 || k <= minK) break;
    k = Math.max(minK, k * (1 - over) * 0.99);
    el.style.fontSize = (el.__ppFitBase * k).toFixed(2) + 'px';
  }
  return overflowShare(el) > 0.002;
}

/* Title pills that still don't fit at the smallest size wrap onto two lines (.is-wrapped) instead of running over the buttons beside them */
const WRAP_K = 0.72;
/* Text that can end in … (a row's name) only shrinks to this: a long name reads better cut short than tiny */
const ELLIPSIS_K = 0.8;

function fitOne(el, minK) {
  if (el.__ppFitSet === undefined || el.style.fontSize !== el.__ppFitSet) {
    el.__ppFitOrig = el.style.fontSize;
    el.classList.remove('is-wrapped');
    el.style.fontSize = el.__ppFitOrig;
    el.__ppFitBase = parseFloat(getComputedStyle(el).fontSize) || 16;
  }
  el.classList.remove('is-wrapped');
  el.style.fontSize = el.__ppFitOrig;
  const least = getComputedStyle(el).textOverflow === 'ellipsis' ? Math.max(minK, ELLIPSIS_K) : minK;
  if (shrink(el, 1, least) && el.classList.contains('pp-title')) {
    el.classList.add('is-wrapped');
    el.style.fontSize = (el.__ppFitBase * WRAP_K).toFixed(2) + 'px';
    shrink(el, WRAP_K, minK);
  }
  el.__ppFitSet = el.style.fontSize;
}

let fitQueued = false;
let fitObserver = null;

function fitAll() {
  fitQueued = false;
  const minK = fitMinScale();
  for (const el of document.querySelectorAll('.pp-fit')) if (el.getClientRects().length) fitOne(el, minK);
  if (fitObserver) fitObserver.takeRecords();
}

function queueFit() {
  if (!fitQueued) {
    fitQueued = true;
    window.requestAnimationFrame(fitAll);
  }
}

function startFit() {
  if (fitObserver || typeof MutationObserver === 'undefined') return;
  fitObserver = new MutationObserver(queueFit);
  fitObserver.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
  if (window.ResizeObserver) new ResizeObserver(queueFit).observe(document.documentElement);
  window.addEventListener('resize', queueFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueFit);
  queueFit();
}

/* ---- Tap away ---- */
function startTapAway() {
  if (window.__ppTapAway) return;
  window.__ppTapAway = true;
  document.addEventListener('pointerdown', (e) => {
    for (const pop of document.querySelectorAll('[data-pp-popup]')) {
      if (pop.contains(e.target)) continue;
      const btn = pop.querySelector('[data-pp-dismiss]');
      if (btn) btn.click();
    }
  }, true);
}

/** Start fit and tap away once, if there is a page. */
export function startBehaviours() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  startFit();
  startTapAway();
}
