/* HomeView «V» · diagram V2 · feature: home · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ExpiryController (association) shows expiring items
 *   ───> ReelImportController (association) opens video import
 *   ───> MacroController (association) shows daily macros
 */
export class HomeView extends View {
  /** +showNavigation() void */
  showNavigation() {
    throw new Error('Not built yet: HomeView.showNavigation');
  }

  /** +showExpiringItems(List<FoodBatch> batches) void */
  showExpiringItems(batches) {
    throw new Error('Not built yet: HomeView.showExpiringItems');
  }

  /** +showActiveListIndicator(int count) void */
  showActiveListIndicator(count) {
    throw new Error('Not built yet: HomeView.showActiveListIndicator');
  }

  /** +showMacroSummary(DailyMacroSummary summary) void */
  showMacroSummary(summary) {
    throw new Error('Not built yet: HomeView.showMacroSummary');
  }

  /** +showImportShortcut() void */
  showImportShortcut() {
    throw new Error('Not built yet: HomeView.showImportShortcut');
  }
}
