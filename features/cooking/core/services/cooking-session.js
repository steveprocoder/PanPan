/* Helper, not on class diagram · the one cooking session every CookingController shares, and the tick that keeps its timers going while other screens are open; never saved */
import { emit } from '../../../../core/event-bus.js';
import { keepAwake } from '../../../../shared/phone/services/keep-awake.js';

/** The prototype's tick */
const TICK_MS = 500;

let session = null;
let onFinished = () => {};
let ticking = null;

/**
 *   current                    the CookingSession being cooked (or just finished), or null
 *   begin(session, finished)   makes it the current one. finished(timer) is called when one of its timers runs out, whichever screen is open
 *   changed(timer)             call it after starting, pausing, resuming or cancelling a timer: tells the screens, and ticks while one runs
 *   stopTimers()               cancels every timer (the recipe is done, or another one starts)
 *   reset()                    as if the app had just started (tests; Reset demo reloads the page)
 * Each change, and each tick of a running timer, emits 'cooking:timer-changed' { timerId, status, remainingSeconds }.
 */
export const cookingSession = {
  get current() {
    return session;
  },
  begin(next, finished) {
    session = next;
    onFinished = finished;
  },
  changed(timer) {
    tell(timer);
    const running = session?.timers.some((other) => other.status === 'running');
    if (running && ticking === null) {
      ticking = setInterval(tick, TICK_MS);
      keepAwake(true); // a sleeping phone can't ring
    }
    if (!running) stopTicking();
  },
  stopTimers() {
    for (const timer of session?.timers.splice(0) ?? []) {
      if (timer.status === 'done') continue;
      timer.cancel();
      tell(timer);
    }
    stopTicking();
  },
  reset() {
    this.stopTimers();
    session = null;
    onFinished = () => {};
  },
};

function tick() {
  const running = session.timers.filter((timer) => timer.status === 'running');
  for (const timer of running) {
    const finished = timer.hasFinished();
    tell(timer);
    if (finished) onFinished(timer);
  }
  if (!session.timers.some((timer) => timer.status === 'running')) stopTicking();
}

function stopTicking() {
  if (ticking !== null) keepAwake(false);
  clearInterval(ticking);
  ticking = null;
}

function tell({ timerId, status, remainingSeconds }) {
  emit('cooking:timer-changed', { timerId, status, remainingSeconds });
}
