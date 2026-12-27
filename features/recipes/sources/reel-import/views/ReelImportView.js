/* ReelImportView «V» · diagram V2 · feature: recipes/reel-import · status: stub */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { RecipeEditor } from './parts/RecipeEditor.js';

/**
 * Links on the diagram:
 *   ───> ReelImportController (association) imports and reviews
 *   ───> ShoppingListController (association) adds confirmed shortfalls · Phase 7
 *   ───> CookingController (association) cooks reviewed recipe · Phase 7
 *   ───> ARController (association) opens AR for cooking session · Phase 7
 *
 * Check recipe: for a recipe from a link and one typed in. The box a link is pasted in is on Saved (core's AddRecipe), so showLinkInput isn't built.
 * Built: showShareConfirmation, showRecipeEditor, showMissingQuantityPrompt, showImportFailure and showManualEntryOption.
 * The second argument of showRecipeEditor, `scene`, is not on V4 (services/recipe-draft.js works it out, and ReelImportController adds to it).
 */
export class ReelImportView extends View {
  #editor = null;

  render() {
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Check recipe' });
    return this.el;
  }

  /** +showLinkInput() void */
  showLinkInput() {
    throw new Error('Not built yet: ReelImportView.showLinkInput');
  }

  /** +showShareConfirmation(ReelImport reelImport) void · the link arrived: what happens to it, and what to do now */
  showShareConfirmation(reelImport) {
    if (this.el) this.#editor.explain(reelImport.platform === 'website' ? 'page' : 'post');
  }

  /** +showProgress(String stage) void */
  showProgress(stage) {
    throw new Error('Not built yet: ReelImportView.showProgress');
  }

  /** +showRecipeEditor(Recipe draft) void · the first call builds the screen; after that only what changed is drawn, so typing goes on */
  showRecipeEditor(draft, scene) {
    if (!this.el) return; // closed while it was being saved
    if (!this.#editor) {
      this.#editor = RecipeEditor(scene);
      this.el.append(...this.#editor.els);
    }
    this.#editor.update(scene);
  }

  /** +showMissingQuantityPrompt(List<RecipeIngredient> items) void · "? 2": how many have no amount yet. They can stay that way */
  showMissingQuantityPrompt(items) {
    if (this.el) this.#editor.missing(items.length);
  }

  /** +showHaveAndNeed(RecipeMatch match) void */
  showHaveAndNeed(match) {
    throw new Error('Not built yet: ReelImportView.showHaveAndNeed');
  }

  /** +showImportFailure(String reason) void */
  showImportFailure(reason) {
    if (this.el) this.#editor.fail(reason);
  }

  /** +showManualEntryOption() void · nothing came out of the link: start typing */
  showManualEntryOption() {
    if (this.el) this.#editor.start();
  }

  /** +showCookOptions(Recipe recipe) void */
  showCookOptions(recipe) {
    throw new Error('Not built yet: ReelImportView.showCookOptions');
  }
}
