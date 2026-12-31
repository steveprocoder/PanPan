/* CookingView «V» · diagram V2 · feature: cooking/phone · status: stub */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { on } from '../../../../../core/event-bus.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { MacroController } from '../../../../macros/index.js';
import { mmss, percentLeft, timerChipText } from '../../../core/services/cooking-text.js';
import { MealDone } from './parts/MealDone.js';

/** Two taps this close together, in ms, are one double tap */
const DOUBLE_TAP_MS = 500;

/**
 * Links on the diagram:
 *   ───> CookingController (association) navigates steps and timers
 *   ───> MacroController (association) logs confirmed portion eaten · one of its own, from macros' index.js
 *
 * Cook with phone: one step at a time with the food it uses and its timer, then Meal done (parts/MealDone.js). The controller calls showStep, showProgress,
 * showStepIngredients and, when the step has a time, showTimer. On each tick only the time and the bar change, so the timer's buttons
 * keep their focus and every tap counts.
 * Built: everything but showSourceReference (imported recipes, Phase 7).
 * The second argument of showStep, `scene`, is not on V4 (see CookingController).
 *
 * new CookingView(controller)               the app's macros
 * new CookingView(controller, { macros, now })   another MacroController and clock, in ms (tests)
 */
export class CookingView extends View {
  #scene = null;
  #stepId = null;
  #timer = null;
  #shownTimer = null; // { timerId, state } of the timer drawn now
  #last = false;
  #parts = null;
  #stop = null;
  #macros;
  #meal = null;
  #now;
  #nextAt = -Infinity; // when Next was last tapped

  constructor(controller = null, { macros = new MacroController(), now = Date.now } = {}) {
    super(controller);
    this.#now = now;
    this.#macros = macros;
  }

  render() {
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Cook with phone' });
    this.#stop = on('cooking:timer-changed', (change) => this.#tick(change));
    return this.el;
  }

  destroy() {
    this.#stop?.();
    this.#stop = null;
    super.destroy();
  }

  /** +showStep(RecipeStep step) void · what to do now. The first call builds the screen; the same step again only redraws the other timers */
  showStep(step, scene) {
    if (!this.el) return;
    this.#scene = scene;
    if (!this.#parts) this.#build();
    const { card, text, timer } = this.#parts;
    if (step.stepId !== this.#stepId) {
      this.#stepId = step.stepId;
      text.textContent = step.instruction;
      timer.replaceChildren();
      this.#timer = null;
      this.#shownTimer = null;
      card.scrollTop = 0;
      card.classList.remove('is-new');
      void card.offsetWidth; // so the slide starts again
      card.classList.add('is-new');
    }
    this.#showOtherTimers();
  }

  /** +showProgress(int current, int total) void · the dots, the number and "Step 2 of 4", and which of Back, Next and Done there are */
  showProgress(current, total) {
    if (!this.el) return;
    const { dots, number, of, back, next } = this.#parts;
    dots.replaceChildren(...Array.from({ length: total }, (_, i) => h('span', { class: ['pp-steps-dot', i + 1 < current && 'is-done', i + 1 === current && 'is-now'] })));
    number.textContent = current;
    of.textContent = `Step ${current} of ${total}`;
    this.#last = current === total;
    back.disabled = current === 1;
    next.querySelector('span').textContent = this.#last ? 'Done' : 'Next';
  }

  /** +showStepIngredients(List<RecipeIngredient> items) void · the food this step uses, with how much for this many people */
  showStepIngredients(items) {
    if (!this.el) return;
    this.#parts.food.replaceChildren(...items.map(({ ingredientId, displayText }) => {
      const { icon, text } = this.#scene.amounts[ingredientId];
      return h('span', { class: 'pp-chip pp-steps-chip', role: 'img', 'aria-label': `${displayText}, ${text}` }, PanPan.Emoji({ name: icon, size: 28, alt: '' }), text);
    }));
  }

  /** +showTimer(CookingTimer timer) void · this step's timer: not started, running, paused or done */
  showTimer(timer) {
    if (!this.el) return;
    this.#timer = timer;
    const { timerId, status: state, remainingSeconds, durationSeconds } = timer;
    if (this.#shownTimer?.timerId === timerId && this.#shownTimer.state === state) {
      this.#showTime(remainingSeconds);
      return;
    }
    const slot = this.#parts.timer;
    const focused = slot.contains(document.activeElement);
    const { actions } = this.#scene;
    slot.replaceChildren(PanPan.StepTimer({
      state, time: mmss(remainingSeconds), pct: percentLeft(remainingSeconds, durationSeconds), mock: state === 'running' || state === 'paused',
      label: `Timer for step ${this.#parts.number.textContent}`,
      onStart: () => this.controller?.startStepTimer(), onPause: actions.pauseTimer, onResume: actions.resumeTimer, onCancel: actions.cancelTimer,
    }));
    this.#shownTimer = { timerId, state };
    if (focused) slot.querySelector('button')?.focus();
  }

  /** +showSourceReference(String url, int timestampSeconds) void */
  showSourceReference(url, timestampSeconds) {
    throw new Error('Not built yet: CookingView.showSourceReference');
  }

  /** +showCompletion() void · the meal is saved: what was logged, and the way Home or to My Macros */
  showCompletion() {
    this.#meal?.saved();
  }

  /** +showLogMealPrompt(CookingSession session) void · Meal done: "Enjoy!", how much of it you ate and where the rest goes */
  showLogMealPrompt(session, { tookFood = true, keepRest } = {}) {
    if (!this.el || !this.#parts || this.#parts.finished) return;
    this.#parts.finished = true;
    this.#meal = MealDone({ session, tookFood, keepRest, macros: this.#macros, onSaved: () => this.showCompletion() });
    this.el.dataset.screenLabel = 'Meal done';
    this.#parts.body.replaceChildren(...this.#meal.children);
    this.#parts.body.scrollTop = 0;
    this.#meal.focus();
  }

  #build() {
    const button = (label, onClick, name) => PanPan.PrimaryButton({ onClick, 'aria-label': name, children: h('span', {}, label) });
    // Next turns into Done on the last step: the second tap of a double tap mustn't finish the recipe
    const onNext = () => {
      if (!this.#last) {
        this.#nextAt = this.#now();
        return this.controller?.nextStep();
      }
      return this.#now() - this.#nextAt < DOUBLE_TAP_MS ? undefined : this.controller?.completeSession(true);
    };
    const parts = {
      dots: h('div', { class: 'pp-steps-dots', 'aria-hidden': true }),
      number: h('span', { class: 'pp-steps-number', 'aria-hidden': true }),
      of: h('span', { class: 'caption pp-muted' }),
      text: h('div', { class: 'pp-steps-text', 'aria-live': 'polite' }),
      food: h('div', { class: 'pp-steps-food' }),
      timer: h('div', { class: 'pp-steps-timer' }),
      others: h('div', { class: 'pp-steps-others' }),
      back: button('Back', () => this.controller?.previousStep(), 'Back one step'),
      next: button('Next', onNext),
      finished: false,
    };
    parts.card = h('section', { class: 'pp-card pp-steps-card' }, h('div', { class: 'pp-shine-line' }),
      h('div', { class: 'pp-steps-head' }, parts.number, parts.of), parts.text, parts.food, parts.timer);
    parts.body = h('div', { class: 'pp-screen-body' }, parts.dots, parts.card, parts.others,
      h('div', { class: 'pp-receipt-actions' }, h('div', { class: 'pp-receipt-action' }, parts.back), h('div', { class: 'pp-receipt-action' }, parts.next)));
    this.#parts = parts;
    this.el.replaceChildren(
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: this.#scene.title }))),
      parts.body);
  }

  /** The recipe's timers on other steps: a chip each, which goes to its step */
  #showOtherTimers() {
    const { others, next } = this.#parts;
    const focused = others.contains(document.activeElement);
    others.replaceChildren(...this.#scene.timers.map(({ timerId, stepNumber, status, remainingSeconds }) =>
      h('button', { type: 'button', class: 'pp-chip pp-steps-other', 'data-timer': timerId, 'aria-label': `Go to step ${stepNumber}, its timer`, onClick: () => this.#scene.actions.goToStep(stepNumber) },
        PanPan.Emoji({ name: 'timer', size: 18, alt: '' }), h('span', {}, timerChipText(stepNumber, status, remainingSeconds)))));
    if (focused) next.focus();
  }

  /** A timer ticked, changed or finished: change what is on the screen, not the whole step */
  #tick({ timerId, status, remainingSeconds }) {
    if (!this.el || !this.#parts || this.#parts.finished) return;
    if (timerId === this.#timer?.timerId) {
      if (status !== 'cancelled') this.showTimer(this.#timer); // a cancelled one is replaced by the controller
      return;
    }
    const other = this.#scene.timers.find((timer) => timer.timerId === timerId);
    const words = [...this.#parts.others.children].find((chip) => chip.dataset.timer === timerId)?.querySelector('span');
    if (other && words) words.textContent = timerChipText(other.stepNumber, status, remainingSeconds);
  }

  #showTime(remainingSeconds) {
    const slot = this.#parts.timer;
    slot.querySelector('.pp-timer-time').textContent = mmss(remainingSeconds);
    slot.querySelector('.pp-timer-bar > span').style.width = percentLeft(remainingSeconds, this.#timer.durationSeconds) + '%';
  }
}
