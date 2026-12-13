/* RecipeSuggestionView «V» · diagram V2 · feature: recipes · status: stub */
import { View } from '../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> RecipeController (association) filters and selects
 */
export class RecipeSuggestionView extends View {
  /** +showMatches(List<RecipeMatch> matches) void */
  showMatches(matches) {
    throw new Error('Not built yet: RecipeSuggestionView.showMatches');
  }

  /** +showFilters(RecipeFilter filter) void */
  showFilters(filter) {
    throw new Error('Not built yet: RecipeSuggestionView.showFilters');
  }

  /** +showClosestMatches(List<RecipeMatch> matches) void */
  showClosestMatches(matches) {
    throw new Error('Not built yet: RecipeSuggestionView.showClosestMatches');
  }

  /** +showAIUnavailableMessage() void */
  showAIUnavailableMessage() {
    throw new Error('Not built yet: RecipeSuggestionView.showAIUnavailableMessage');
  }
}
