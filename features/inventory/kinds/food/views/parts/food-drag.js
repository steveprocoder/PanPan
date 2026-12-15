/* Helper, not on class diagram · dragging food to the bin or the plate: the ghost under the finger, the bin's lid, the drop and the bump (the prototype's onDown, onMove and onUp) */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';
import { waitFor } from './motion.js';

/** A drag starts after this much movement, in px: a finger wobbles more than a mouse */
const START_MOUSE = 6;
const START_FINGER = 14;
/** The bin and plate catch food this far beyond their edges; the lid opens within this distance of the bin's middle */
const CATCH = 18;
const NEAR_BIN = 120;
/** Where food lands, as a share of the target's height: in the bin's mouth, on the plate */
const LANDS = { bin: 0.6, plate: 0.4 };

/** The hint over the bin shows until the first drop of the session */
let hintSeen = false;
export const dropHint = { get seen() { return hintSeen; } };

/**
 * foodDrag({ frame, targets, onStart, onDrop, onChange }) → { active, press(event, tile, element), cancel() }
 *   frame               the screen's element; the ghost goes in it
 *   targets             () → { bin, plate }: their .pp-drop-target elements
 *   onStart()           the drag began (the food card closes)
 *   onDrop(tile, 'bin' | 'plate')   the food has landed
 *   onChange(dragging)  for the hint: hidden while dragging
 * A press on a food calls press(); everything after that is listened for on the window, so a redraw can't lose the drag.
 */
export function foodDrag({ frame, targets, onStart, onDrop, onChange }) {
  let press = null;
  let ghost = null;

  /** Screen px to the frame's own px (the phone mock-up may be scaled) */
  const inFrame = (x, y) => {
    const box = frame.getBoundingClientRect();
    const scale = box.width / frame.offsetWidth || 1;
    return { x: (x - box.left) / scale, y: (y - box.top) / scale, scale };
  };
  const over = (target, e) => {
    const box = target.getBoundingClientRect();
    return e.clientX > box.left - CATCH && e.clientX < box.right + CATCH && e.clientY > box.top - CATCH && e.clientY < box.bottom + CATCH;
  };
  const targetAt = (e) => {
    const { bin, plate } = targets();
    return over(bin, e) ? 'bin' : over(plate, e) ? 'plate' : null;
  };
  const near = (e) => {
    const box = targets().bin.getBoundingClientRect();
    const { scale } = inFrame(0, 0);
    return Math.hypot(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2)) < NEAR_BIN * scale;
  };
  const react = (hot, lidOpen) => {
    const { bin, plate } = targets();
    bin.classList.toggle('is-hot', hot === 'bin');
    plate.classList.toggle('is-hot', hot === 'plate');
    bin.classList.toggle('is-open', lidOpen);
  };
  const put = ({ x, y }) => {
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
  };

  const move = (e) => {
    if (e.pointerId !== press.pointerId) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < (press.mouse ? START_MOUSE : START_FINGER)) return;
      ghost = h('div', { class: 'pp-drag-ghost', 'aria-hidden': true }, PanPan.Emoji({ name: press.tile.icon, size: 40, alt: '' }));
      frame.append(ghost);
      press.element.classList.add('is-lifted');
      onStart();
      onChange(true);
    }
    put(inFrame(e.clientX, e.clientY));
    const hot = targetAt(e);
    react(hot, hot === 'bin' || near(e));
  };

  const stopListening = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
  };
  const finish = () => {
    ghost?.remove();
    ghost = null;
    press?.element.classList.remove('is-lifted');
    press = null;
    react(null, false);
    onChange(false);
  };
  function cancel() {
    if (!press) return;
    stopListening();
    if (ghost) finish();
    press = null;
  }

  async function up(e) {
    if (e.pointerId !== press.pointerId) return;
    stopListening();
    if (!ghost) {
      press = null;
      return;
    }
    press.element.dispatchEvent(new CustomEvent('pp-drag-end'));
    const name = targetAt(e);
    if (!name) {
      finish();
      return;
    }
    const { tile } = press;
    const target = targets()[name];
    const box = target.getBoundingClientRect();
    react(name, name === 'bin');
    ghost.classList.add('is-dropping');
    put(inFrame(box.left + box.width / 2, box.top + box.height * LANDS[name]));
    await waitFor(frame, '--duration-drop', 180);
    hintSeen = true;
    finish();
    target.classList.add('is-bumped');
    onDrop(tile, name);
    await waitFor(frame, '--duration-release', 160);
    target.classList.remove('is-bumped');
  }

  return {
    get active() { return Boolean(ghost); },
    press(e, tile, element) {
      if (press || (e.pointerType === 'mouse' && e.button !== 0)) return;
      press = { tile, element, pointerId: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
    },
    cancel,
  };
}
