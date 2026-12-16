/* Helper, not on class diagram · tests for CookingSession and CookingTimer (with a clock the test moves), the shared session's tick, and how timers read */
import { CookingSession } from '../models/CookingSession.js';
import { CookingTimer } from '../models/CookingTimer.js';
import { cookingSession } from '../services/cooking-session.js';
import { mmss, percentLeft, timerChipText } from '../services/cooking-text.js';
import { on } from '../../../../core/event-bus.js';
import { deepEqual, equal } from '../../../../tools/assert.js';

const recipe = { steps: [1, 2, 3], getSteps: () => ['chop', 'fry', 'eat'], getIngredients: () => ['onion', 'oil'] };
function newSession() {
  const session = new CookingSession({ sessionId: 's1', recipeId: 'r1', servings: 2, currentStepIndex: 0, guidanceMode: 'phone', status: 'active' });
  session.recipe = recipe;
  return session;
}
function newTimer(durationSeconds = 60, id = 't1') {
  const clock = { ms: 1000 };
  const timer = new CookingTimer({ timerId: id, durationSeconds, sessionId: 's1', stepId: 'step-1' }, { now: () => clock.ms });
  return { timer, pass: (seconds) => { clock.ms += seconds * 1000; } };
}

export function aSessionStopsAtBothEnds() {
  const session = newSession();
  equal(session.previousStep(), false);
  equal(session.getCurrentStep(), 'chop');
  deepEqual([session.nextStep(), session.nextStep(), session.nextStep()], [true, true, false]);
  deepEqual([session.getCurrentStep(), session.currentStepIndex], ['eat', 2]);
  equal(session.previousStep(), true);
  equal(session.getCurrentStep(), 'fry');
  deepEqual(session.getUsedIngredients(), ['onion', 'oil']);
}

export function aSessionPausesResumesAndCompletes() {
  const session = newSession();
  session.resume();
  equal(session.status, 'active');
  session.pause();
  equal(session.status, 'paused');
  session.resume();
  equal(session.status, 'active');
  session.complete();
  session.pause();
  equal(session.status, 'done', 'done stays done');
  deepEqual(session.validate(), []);
}

export function aTimerCountsDownAndFinishesOnce() {
  const { timer, pass } = newTimer(60);
  deepEqual([timer.status, timer.remainingSeconds], ['idle', 60]);
  timer.start();
  pass(0.4);
  deepEqual([timer.status, timer.remainingSeconds], ['running', 60], 'rounded up');
  pass(20);
  equal(timer.remainingSeconds, 40);
  equal(timer.hasFinished(), false);
  timer.start();
  equal(timer.remainingSeconds, 40, 'a second start changes nothing');
  pass(400);
  deepEqual([timer.remainingSeconds, timer.hasFinished(), timer.status], [0, true, 'done'], 'even after the phone was asleep');
}

export function aPausedTimerKeepsItsTime() {
  const { timer, pass } = newTimer(60);
  timer.pause();
  equal(timer.status, 'idle', 'nothing to pause');
  timer.start();
  pass(25);
  timer.pause();
  pass(1000);
  deepEqual([timer.status, timer.remainingSeconds, timer.hasFinished()], ['paused', 35, false]);
  timer.resume();
  pass(5);
  equal(timer.remainingSeconds, 30);
  timer.cancel();
  deepEqual([timer.status, timer.remainingSeconds], ['cancelled', 60]);
  timer.resume();
  equal(timer.status, 'cancelled');
  timer.start();
  equal(timer.status, 'running');
}

export function aTimersRecordHasTheTimeLeft() {
  const { timer, pass } = newTimer(90);
  timer.start();
  pass(30);
  deepEqual(timer.toJSON(), { timerId: 't1', durationSeconds: 90, remainingSeconds: 60, status: 'running', sessionId: 's1', stepId: 'step-1' });
  deepEqual(timer.validate(), []);
  const copy = CookingTimer.fromJSON({ ...timer.toJSON(), status: 'paused' });
  equal(copy.remainingSeconds, 60);
}

export async function theTickTellsScreensAndEndsWithTheLastTimer() {
  cookingSession.reset();
  const heard = [];
  const finished = [];
  const stop = on('cooking:timer-changed', (event) => heard.push(event));
  const session = newSession();
  const { timer, pass } = newTimer(10);
  session.timers.push(timer);
  cookingSession.begin(session, (done) => finished.push(done.timerId));
  timer.start();
  cookingSession.changed(timer);
  deepEqual(heard, [{ timerId: 't1', status: 'running', remainingSeconds: 10 }]);
  pass(4);
  await new Promise((resolve) => { setTimeout(resolve, 550); });
  deepEqual(heard.at(-1), { timerId: 't1', status: 'running', remainingSeconds: 6 });
  pass(6);
  await new Promise((resolve) => { setTimeout(resolve, 550); });
  deepEqual(heard.at(-1), { timerId: 't1', status: 'done', remainingSeconds: 0 });
  deepEqual(finished, ['t1']);
  const { length } = heard;
  await new Promise((resolve) => { setTimeout(resolve, 550); });
  equal(heard.length, length, 'nothing runs, so nothing ticks');
  stop();
  cookingSession.reset();
  equal(cookingSession.current, null);
}

export function timersReadAsInThePrototype() {
  deepEqual([mmss(252), mmss(60), mmss(5), mmss(0)], ['4:12', '1:00', '0:05', '0:00']);
  deepEqual([percentLeft(30, 60), percentLeft(0, 0)], [50, 100]);
  deepEqual([timerChipText(2, 'running', 252), timerChipText(2, 'paused', 252), timerChipText(3, 'done', 0)], ['Step 2 · 4:12', 'Step 2 · 4:12 ❚❚', 'Step 3 · done']);
}
