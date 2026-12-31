/* MacroGoalView «V» · diagram V2 · feature: macros · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { router } from '../../../core/router.js';
import { MacroController } from '../controllers/MacroController.js';
import { StepRow } from './parts/StepRow.js';
import { keepFocus } from './parts/keep-focus.js';

/** The goals in order: each − or + changes one by this much. Its lowest and highest are in the schema */
const ROWS = [
  { field: 'dailyEnergyKcal', label: 'Calories', unit: 'kcal', step: 50 },
  { field: 'dailyProteinGrams', label: 'Protein', unit: 'g', step: 5 },
  { field: 'dailyCarbohydrateGrams', label: 'Carbs', unit: 'g', step: 5 },
  { field: 'dailyFatGrams', label: 'Fat', unit: 'g', step: 5 },
];

/**
 * Links on the diagram:
 *   ───> MacroController (association) sets daily goals
 *
 * The daily goals, inside Settings' Macro tracking card: it has no screen of its own. It loads the goals itself when it is built.
 *
 * new MacroGoalView()              a MacroController of its own
 * new MacroGoalView(controller)    another one (tests)
 */
export class MacroGoalView extends View {
  #rows = null;
  #errors = null;

  constructor(controller = new MacroController()) {
    super(controller);
    controller.attach(this);
  }

  render() {
    this.#rows = h('div');
    this.#errors = h('div', { class: 'caption pp-muted', role: 'status' });
    this.el = h('div', { class: 'pp-set-goals' }, h('div', { class: 'caption pp-muted' }, 'Daily goals'), this.#rows, this.#errors,
      h('button', { type: 'button', class: 'pp-pill-button', onClick: () => this.#openMacros() }, 'Open My Macros'));
    this.#load();
    return this.el;
  }

  /** +showGoalForm(MacroGoal goal) void · a row each. A tap shows at once and is saved after */
  showGoalForm(goal) {
    if (!this.el) return; // closed while the goals were loading
    const change = ({ field, step }, by) => {
      const { min, max } = goal.constructor.schema[field];
      const next = Math.max(min, Math.min(max, goal[field] + by * step));
      if (next === goal[field]) return undefined;
      goal[field] = next;
      this.showGoalForm(goal);
      return this.#save(goal);
    };
    keepFocus(this.#rows, () => this.#rows.replaceChildren(...ROWS.map((row) => StepRow({
      label: row.label, name: `${row.label} goal`, text: `${goal[row.field]} ${row.unit}`, key: row.field,
      less: { label: `${row.label} goal down`, onClick: () => change(row, -1) }, more: { label: `${row.label} goal up`, onClick: () => change(row, 1) },
    }))));
  }

  /** +showValidationErrors(List<String> errors) void · why the goals weren't saved. The steps can't go too low or too high, so there are none from here */
  showValidationErrors(errors) {
    if (this.el) this.#errors.textContent = errors.join('. ');
  }

  /** It couldn't be saved: back to what was */
  async #save(goal) {
    try {
      await this.controller.setGoal(goal);
    } catch (error) {
      await this.#load();
      throw error;
    }
  }

  async #load() {
    this.showGoalForm(await this.controller.loadGoal());
  }

  /** Back to it when it is the screen below */
  #openMacros() {
    return router.stack.at(-2) === 'macros' ? router.back() : router.go('macros');
  }
}
