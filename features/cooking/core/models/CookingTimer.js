/* CookingTimer «M» · diagram V2 · feature: cooking · status: built */
import { Model } from '../../../../core/base/Model.js';
import { CookingTimerSchema } from '../schema/cooking-timer.schema.js';

/**
 * Fields: CookingTimerSchema in ../schema/cooking-timer.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeStep [0..* to 0..1] (association) times
 *
 * status: 'idle', 'running', 'paused', 'done' or 'cancelled'. While it runs, remainingSeconds is worked out from the time it ends, so it
 * stays right when the phone was asleep or the screen closed. That end time and the clock are runtime state, not schema fields, and
 * so is step, the RecipeStep it times (stepId is the field).
 *
 * new CookingTimer(fields)               the real clock
 * new CookingTimer(fields, { now })      another one, in ms (tests)
 */
export class CookingTimer extends Model {
  static schema = CookingTimerSchema;
  static collection = 'cookingTimers';

  step = null;

  #now;
  #endsAt = null;
  #left = 0;

  constructor(data = {}, { now = Date.now } = {}) {
    super(data);
    this.#now = now;
    this.status ||= 'idle';
    this.#left = this.remainingSeconds ?? this.durationSeconds ?? 0;
    Object.defineProperty(this, 'remainingSeconds', {
      enumerable: true,
      get: () => (this.#endsAt === null ? this.#left : Math.max(0, Math.ceil((this.#endsAt - this.#now()) / 1000))),
      set: (seconds) => this.#hold(seconds),
    });
  }

  /** +start() void · from the beginning; a timer that is running or paused stays as it is */
  start() {
    if (this.status === 'running' || this.status === 'paused') return;
    this.#hold(this.durationSeconds);
    this.#run();
  }

  /** +pause() void */
  pause() {
    if (this.status !== 'running' || this.hasFinished()) return;
    this.#hold(this.remainingSeconds);
    this.status = 'paused';
  }

  /** +resume() void · goes on with the time that was left */
  resume() {
    if (this.status === 'paused') this.#run();
  }

  /** +cancel() void · stops it, with all its time back */
  cancel() {
    this.#hold(this.durationSeconds);
    this.status = 'cancelled';
  }

  /** +hasFinished() bool · true once its time is up. A running timer becomes 'done' the first time this is asked after that */
  hasFinished() {
    if (this.status === 'running' && this.remainingSeconds === 0) {
      this.#hold(0);
      this.status = 'done';
    }
    return this.status === 'done';
  }

  #run() {
    this.#endsAt = this.#now() + this.#left * 1000;
    this.status = 'running';
  }

  /** Stop the clock with this much left */
  #hold(seconds) {
    this.#left = seconds;
    this.#endsAt = null;
  }
}
