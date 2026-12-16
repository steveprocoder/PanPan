/* Helper, not on class diagram · how a cooking timer reads on screen, ported from the prototype: mmss, its bar and the chip of another step's timer */

/** 252 → '4:12' */
export const mmss = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.max(0, seconds) % 60).padStart(2, '0')}`;

/** How much is left, 0 to 100 */
export const percentLeft = (remainingSeconds, durationSeconds) => (durationSeconds ? Math.round(remainingSeconds / durationSeconds * 100) : 100);

/** 'Step 2 · 4:12', with ❚❚ while it is paused, or 'Step 2 · done' */
export const timerChipText = (stepNumber, status, remainingSeconds) =>
  `Step ${stepNumber} · ${status === 'done' ? 'done' : mmss(remainingSeconds)}${status === 'paused' ? ' ❚❚' : ''}`;
