/* RecipeDetailView «V» · diagram V2 · feature: recipes · status: built */
import { View } from '../../../../core/base/View.js';
import { h } from '../../../../core/dom.js';
import { on } from '../../../../core/event-bus.js';
import { router } from '../../../../core/router.js';
import { PanPan } from '../../../../design-system/components/index.js';
import { MacroController } from '../../../macros/index.js';
import { ShoppingListController } from '../../../shopping/index.js';
import { RecipeIngredients } from './parts/RecipeIngredients.js';
import { RecipeSummary } from './parts/RecipeSummary.js';

/**
 * Links on the diagram:
 *   ───> RecipeController (association) scales and saves
 *   ───> ShoppingListController (association) adds shortfalls · one of its own, from shopping's index.js
 *   ───> CookingController (association) starts cooking · the controller of the 'cookhow' screen, which this view opens with the recipe
 *   ───> ARController (association) opens AR guidance · Phase 7
 *   ───> MacroController (association) previews macros · one of its own, from macros' index.js
 *
 * The Recipe page: parts/ holds one file per card. The controller calls the show methods in the order they are below, each time the
 * recipe, the kitchen or the shopping list changes; the view asks for that with resume() when it hears of a change.
 * The second argument of showRecipe, `scene`, is not on V4 (see RecipeController).
 *
 * new RecipeDetailView(controller)                         the app's shopping list and macros
 * new RecipeDetailView(controller, { shopping, macros })   another ShoppingListController and MacroController (tests)
 */
export class RecipeDetailView extends View {
  /** -int selectedServings */
  selectedServings = null;

  #shopping;
  #macros;
  #scene = null;
  #recipe = null;
  #title = null;
  #heart = null;
  #edit = null;
  #summary = null;
  #ingredients = null;
  #stops = [];

  constructor(controller = null, { shopping = new ShoppingListController(), macros = new MacroController() } = {}) {
    super(controller);
    this.#shopping = shopping;
    this.#macros = macros;
  }

  render() {
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Recipe' });
    const refresh = () => this.controller?.resume();
    this.#stops = [on('inventory:changed', refresh), on('shopping:changed', refresh)];
    return this.el;
  }

  destroy() {
    for (const stop of this.#stops) stop();
    this.#stops = [];
    super.destroy();
  }

  /** +showRecipe(Recipe recipe) void · its name, heart (your own has Edit instead), pictures, time and number of people. The first call builds the page */
  showRecipe(recipe, scene) {
    if (!this.el) return; // closed while the kitchen was loading
    this.#scene = scene;
    this.#recipe = recipe;
    this.selectedServings = scene.servings;
    if (!this.#summary) this.#build();
    this.#summary.recipe(scene);
    if (this.#title.textContent !== recipe.title) this.#title.replaceChildren(PanPan.TitlePill({ children: recipe.title }));
    this.#showHeart(recipe.saved);
    (recipe.isMine ? this.#heart : this.#edit).remove();
    this.#previewMacros(recipe);
  }

  /** +showAvailability(RecipeMatch match) void · "Got everything" or "5 of 6 ready", and a warning when the kitchen can't feed that many */
  showAvailability(match) {
    if (this.el) this.#summary.availability(match);
  }

  /** +showScaledIngredients(List<RecipeIngredient> items) void · a row each, with the amount for selectedServings */
  showScaledIngredients(items) {
    if (this.el) this.#ingredients.rows(items, this.#scene);
  }

  /** +showCookwareStatus(List<CookwareItem> cookware) void · a chip each, faded and dashed when you don't own it */
  showCookwareStatus(cookware) {
    if (this.el) this.#summary.cookware(cookware);
  }

  /** +showMissingActions() void · cook it, or first put what is missing on the list */
  showMissingActions() {
    if (this.el) this.#ingredients.actions(this.#scene);
  }

  /** +showMacrosPerServing(MacroEstimate estimate) void · a chip with what one portion holds, whatever the number of people. null: macro tracking is off, no chip */
  showMacrosPerServing(estimate) {
    if (this.el) this.#summary.macros(estimate);
  }

  /** Worked out from the recipe on the phone: opening one asks nobody anything */
  async #previewMacros(recipe) {
    const estimate = await this.#macros.previewRecipePortion(recipe, 1);
    if (recipe === this.#recipe) this.showMacrosPerServing(estimate);
  }

  #build() {
    this.#heart = h('button', { type: 'button', class: 'pp-icon-button pp-recipe-heart', 'aria-label': 'Save this recipe', onClick: () => this.controller?.saveRecipe(this.#recipe.recipeId) });
    this.#edit = h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': 'Edit this recipe', onClick: () => router.go('draft', { recipeId: this.#recipe.recipeId }) }, h('span', { 'aria-hidden': true }, '✎'));
    this.#title = h('div', { class: 'pp-screen-title' });
    this.#summary = RecipeSummary({ onServings: (servings) => this.#setServings(servings) });
    this.#ingredients = RecipeIngredients({
      frame: this.el,
      onList: () => router.go('list'),
      onCook: () => router.go('cookhow', { recipe: this.#recipe, servings: this.selectedServings }),
      onAddMissing: () => this.#shopping.addMissingIngredients(this.#scene.match),
      onScan: () => this.#scan(),
    });
    this.el.append(
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }), this.#title, this.#heart, this.#edit),
      h('div', { class: 'pp-screen-body pp-scroll-tiles' }, this.#summary.el, this.#ingredients.el));
  }

  /** The number changes at once, so quick taps add up; the amounts follow when the kitchen has been checked */
  #setServings(servings) {
    this.selectedServings = servings;
    this.#summary.setServings(servings);
    this.controller?.changeServings(servings);
  }

  #showHeart(saved) {
    const was = this.#heart.getAttribute('aria-pressed');
    if (was === String(saved)) return;
    this.#heart.setAttribute('aria-pressed', String(saved));
    this.#heart.classList.toggle('is-new', saved && was === 'false'); // it beats when it is turned on, not when the page opens
    this.#heart.replaceChildren(h('span', {}, PanPan.Emoji({ name: saved ? 'heart' : 'heartline', size: 28, alt: '' })));
  }

  /** Scan receipt: the mock receipt prints the shopping list, so what is missing goes on it first */
  async #scan() {
    await this.#shopping.addMissingIngredients(this.#scene.match);
    if (this.el) await this.#shopping.offerInventoryUpdate();
  }
}
