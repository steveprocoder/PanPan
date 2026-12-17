/* MacroDashboardView «V» · diagram V2 · feature: macros · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> MacroController (association) loads totals and trends
 */
export class MacroDashboardView extends View {
  /** +showDailySummary(DailyMacroSummary summary) void */
  showDailySummary(summary) {
    throw new Error('Not built yet: MacroDashboardView.showDailySummary');
  }

  /** +showGoalProgress(MacroValues consumed, MacroValues targets) void */
  showGoalProgress(consumed, targets) {
    throw new Error('Not built yet: MacroDashboardView.showGoalProgress');
  }

  /** +showWeeklyTrend(List<DailyMacroSummary> days) void */
  showWeeklyTrend(days) {
    throw new Error('Not built yet: MacroDashboardView.showWeeklyTrend');
  }

  /** +showIncompleteTotalsNotice() void */
  showIncompleteTotalsNotice() {
    throw new Error('Not built yet: MacroDashboardView.showIncompleteTotalsNotice');
  }
}
