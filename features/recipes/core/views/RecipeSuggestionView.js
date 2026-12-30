/* RecipeSuggestionView «V» · diagram V2 · feature: recipes · status: built */
import { View } from '../../../../core/base/View.js';
import { h } from '../../../../core/dom.js';
import { on } from '../../../../core/event-bus.js';
import { router } from '../../../../core/router.js';
import { RecipeIdeas } from './parts/RecipeIdeas.js';
import { SavedRecipes } from './parts/SavedRecipes.js';
import { WhatDoICook } from './parts/WhatDoICook.js';

/**
 * Links on the diagram:
 *   ───> RecipeController (association) filters and selects
 *
 * What Do I Cook?, Recipe ideas and Saved: three routes, each with its own RecipeSuggestionView. The scene from the controller says
 * which screen to draw; parts/ holds one file per screen. While it is open it asks the controller to show it again whenever the
 * kitchen or the saved recipes change.
 * The second argument of the show methods, `scene`, is not on V4 (see RecipeController). Nor is showAIUnavailableMessage's `why`.
 * Picks are screen state, not data, and opening a screen reads and changes no data, so the view does both itself (CLAUDE.md rule 2).
 */
export class RecipeSuggestionView extends View {
  #part = null;
  #stops = [];

  render() {
    this.el = h('div', { class: 'pp-screen' });
    const refresh = () => this.controller?.resume();
    this.#stops = [on('inventory:changed', refresh), on('recipes:saved', refresh), on('inventory:picks-changed', () => this.#part?.showPicks?.())];
    return this.el;
  }

  destroy() {
    for (const stop of this.#stops) stop();
    this.#stops = [];
    super.destroy();
  }

  /** +showMatches(List<RecipeMatch> matches) void · the best ideas, or every saved recipe; with none left, the way on */
  showMatches(matches, scene) {
    if (this.el) this.#open(scene.screen === 'saved' ? SavedRecipes : RecipeIdeas).cards(matches, scene);
  }

  /** +showFilters(RecipeFilter filter) void · What Do I Cook?: the food to pick. Recipe ideas: the time chips */
  showFilters(filter, scene) {
    if (!this.el) return; // closed while the kitchen was loading
    if (scene.screen === 'pick') this.#open(WhatDoICook).update(scene);
    else this.#open(RecipeIdeas).filters(filter, scene);
  }

  /** +showClosestMatches(List<RecipeMatch> matches) void · the best ideas when there isn't enough food for any of them */
  showClosestMatches(matches, scene) {
    if (this.el) this.#open(RecipeIdeas).cards(matches, scene, { closest: true });
  }

  /** +showAIUnavailableMessage() void · Recipe ideas: "Make something up" failed. why is the error; what is on the screen stays */
  showAIUnavailableMessage(why) {
    if (this.el) this.#open(RecipeIdeas).fail(why);
  }

  /** The screen's part, built the first time something is shown on it */
  #open(Part) {
    if (!this.#part) {
      this.#part = Part({
        onBack: () => router.back(),
        onCook: () => router.go('recipes', { make: true }), // "What do I cook?" asks the AI at once
        onBrowse: () => router.go('saved'),
        onOpen: (recipeId) => router.go('recipe', { recipeId }),
      });
      this.el.replaceChildren(this.#part.el);
    }
    return this.#part;
  }
}
