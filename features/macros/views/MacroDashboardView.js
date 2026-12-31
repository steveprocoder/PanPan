/* MacroDashboardView «V» · diagram V2 · feature: macros · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { router } from '../../../core/router.js';
import { PanPan } from '../../../design-system/components/index.js';
import { INCOMPLETE } from '../services/macro-text.js';
import { MealLogView } from './MealLogView.js';
import { keepFocus } from './parts/keep-focus.js';
import { showLogMessage } from './parts/log-message.js';

/** Each macro has its own colour */
const COLOURS = { proteinGrams: 'var(--strawberry)', carbohydrateGrams: 'var(--butter)', fatGrams: 'var(--leaf)' };
const barColour = (over) => (over ? 'var(--tomato)' : 'var(--caramel)');

/**
 * Links on the diagram:
 *   ───> MacroController (association) loads totals and trends
 *
 * My Macros: the day, its totals against the goals, adding food and what was eaten (MealLogView, `mealLog`), and the week.
 * The second argument of its methods, `scene`, is not on V4 (see MacroController).
 */
export class MacroDashboardView extends View {
  /** Adding food and the eaten list, with the same controller */
  mealLog = null;
  #parts = null;

  render() {
    this.mealLog = new MealLogView(this.controller);
    const step = (sign, label) => h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': label }, sign);
    const parts = {
      earlier: step('‹', 'Day before'), later: step('›', 'Day after'), day: h('div', { class: 'section-heading', 'aria-live': 'polite' }),
      totals: h('div', { class: 'pp-macro-totals' }), notice: h('div', { class: 'caption pp-muted' }),
      days: h('div', { class: 'pp-week-days', role: 'group', 'aria-label': 'Pick a day' }), average: h('div', { class: 'caption pp-muted pp-week-average' }),
    };
    this.#parts = parts;
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'My Macros' },
      h('div', { class: 'pp-screen-head' },
        PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'My Macros' })),
        h('button', { type: 'button', class: 'pp-icon-button pp-macro-settings', 'aria-label': 'Settings, including your daily goals', onClick: () => router.go('settings') },
          PanPan.Emoji({ name: 'settings', size: 28, alt: '' }))),
      h('div', { class: 'pp-screen-body' },
        h('div', { class: 'pp-day-step', role: 'group', 'aria-label': 'Day' }, parts.earlier, parts.day, parts.later),
        h('section', { class: 'pp-card pp-pad pp-macro-card' }, h('div', { class: 'pp-shine-line' }), parts.totals),
        this.mealLog.render(),
        h('section', { class: 'pp-card pp-pad pp-week-card' }, h('div', { class: 'pp-shine-line' }),
          h('h2', { class: 'section-heading' }, 'This week'), parts.days, parts.average)));
    return this.el;
  }

  destroy() {
    this.mealLog?.destroy();
    super.destroy();
  }

  /** +showDailySummary(DailyMacroSummary summary) void · which day it is, and the message about what was just logged */
  showDailySummary(summary, { day, canBack, canForward, earlier, later, message }) {
    if (!this.el) return; // closed while the log was loading
    const { earlier: before, later: after, day: name, notice } = this.#parts;
    name.textContent = day;
    Object.assign(before, { disabled: !canBack, onclick: earlier });
    Object.assign(after, { disabled: !canForward, onclick: later });
    notice.remove();
    showLogMessage(this.el, message);
  }

  /** +showGoalProgress(MacroValues consumed, MacroValues targets) void */
  showGoalProgress(consumed, targets, { kcal, goal, over, left, share, rows }) {
    if (!this.el) return;
    this.#parts.totals.replaceChildren(
      h('div', { class: 'pp-macro-kcal' },
        h('div', {}, h('span', { class: 'title' }, kcal), h('span', { class: 'body pp-muted' }, ` / ${goal} kcal`)),
        h('span', { class: ['caption pp-macro-left', over && 'is-over'] }, left)),
      h('div', { class: 'pp-meter pp-macro-meter' }, h('span', { style: { width: `${share}%`, background: barColour(over) } })),
      ...rows.map((row) => h('div', { class: 'pp-macro-row' },
        h('div', {}, h('span', { class: 'caption' }, row.label), h('span', { class: 'caption pp-muted' }, row.text)),
        h('div', { class: 'pp-meter' }, h('span', { style: { width: `${row.share}%`, background: COLOURS[row.field] } })))));
  }

  /** +showWeeklyTrend(List<DailyMacroSummary> days) void · a bar for each day; tapping one opens it */
  showWeeklyTrend(summaries, { days, average, chosen, open }) {
    if (!this.el) return;
    const { days: spot, average: text } = this.#parts;
    keepFocus(spot, () => spot.replaceChildren(...days.map(({ daysAgo, letter, label, height, over }) => h('button', {
      type: 'button', class: 'pp-week-day', 'aria-pressed': daysAgo === chosen, 'aria-label': label, 'data-key': `day-${daysAgo}`, onClick: () => open(daysAgo),
    }, h('span', { class: 'pp-week-bar', style: { height: `${height}px`, background: barColour(over) } }), h('span', { class: 'caption' }, letter)))));
    text.textContent = average;
  }

  /** +showIncompleteTotalsNotice() void · something eaten that day has a value nobody knows */
  showIncompleteTotalsNotice() {
    if (!this.el) return;
    this.#parts.notice.textContent = INCOMPLETE;
    this.#parts.totals.after(this.#parts.notice);
  }
}
