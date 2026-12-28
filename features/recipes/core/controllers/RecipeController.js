/* RecipeController «C» · diagram V2 · feature: recipes · status: stub */
import { Controller } from '../../../../core/base/Controller.js';
import { repository } from '../../../../core/data/LocalRepository.js';
import { emit } from '../../../../core/event-bus.js';
import { router } from '../../../../core/router.js';
import { today } from '../../../../core/util/dates.js';
import { FoodMatchingService } from '../../../../shared/catalogue/services/FoodMatchingService.js';
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { cookPicks } from '../../../inventory/index.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { isFinished } from '../services/own-recipes.js';
import { findLink } from '../services/recipe-link.js';
import { RecipeRankingService } from '../services/RecipeRankingService.js';
import { pickTiles, recipeCard, recipePage } from '../services/recipe-scenes.js';
import { recipeSession } from '../services/recipe-session.js';
import { sources as allSources } from '../sources.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';
/** Recipe ideas shows the best few */
const IDEAS = 3;
/** The stepper on the recipe page */
const MIN_SERVINGS = 1;
const MAX_SERVINGS = 12;

/**
 * Links on the diagram:
 *   - - > RecipeRankingService (dependency) ranks recipes
 *   - - > RecipeDatabase (dependency) fetches recipes · through the 'database' source (core/sources.js)
 *   - - > AIRecipeService (dependency) generates recipes · Phase 7
 *   - - > LocalRepository (dependency) saves recipes
 *
 * One controller class for every recipe screen; each open screen has its own instance. The route's params say which:
 *   { screen: 'pick' }    What Do I Cook?      showFilters(filter, scene)
 *   { screen: 'ideas' }   Recipe ideas         showFilters, then showMatches or showClosestMatches(matches, scene)
 *   { screen: 'saved' }   Recipes (Browse)     showMatches(matches, scene), for one of its tabs: 'saved', 'mine' or 'everyone'
 *   { recipeId }          the Recipe page      showRecipe(recipe, scene) and the other show methods of RecipeDetailView
 * Built: everything but generateAIRecipe (Phase 7). Every operation is async, as the data is.
 * A recipe the person made (isMine) is kept with the saved ones. It is changed on the 'draft' screen (ReelImportController).
 * A saved recipe is a full copy. It is used instead of the source's one, and is all there is when no source can be reached (UC3).
 *
 * The views' second argument, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is). recipe-scenes.js works it out:
 *   pick    { screen, tiles, showCards, showMacros }
 *   ideas   { screen, cards, onlySaved, actions: { limitTime(minutes), clearFilters() } }
 *   saved   { screen, tab, cards, actions: { openTab(tab), write(), addLink(text), open(recipeId) } }
 *   recipe  recipePage()'s fields, and { match, servings, minServings, maxServings, showCards, showMacros }
 * Views call resume() when the kitchen, the list or the saved recipes change.
 *
 * new RecipeController()                                  the app's repository and the registered sources
 * new RecipeController({ repository, sources, units })    others (tests)
 */
export class RecipeController extends Controller {
  #repository;
  #sources;
  #units;
  #screen = null;
  #tab = 'everyone';
  #recipe = null;
  #servings = null;
  #saving = false;
  #load = 0;

  constructor({ repository: repo = repository, sources = allSources, units = new UnitConversionService() } = {}) {
    super();
    this.#repository = repo;
    this.#sources = sources;
    this.#units = units;
  }

  /** The screen opens. A recipe nobody has (any more) goes back to where it was opened from */
  async enter({ screen = 'recipe', recipeId = null } = {}) {
    this.#screen = screen;
    if (screen === 'recipe' && !await this.selectRecipe(recipeId)) {
      router.backWhenIdle();
      return;
    }
    await this.#show();
  }

  /** Back on top, or something the screen shows has changed: show it as it is now. Your own recipe may have been changed or deleted */
  async resume() {
    if (this.#screen === 'recipe' && this.#recipe?.isMine) {
      const servings = this.#servings;
      const { baseServings } = this.#recipe;
      if (!await this.selectRecipe(this.#recipe.recipeId)) {
        router.backWhenIdle();
        return;
      }
      if (this.#recipe.baseServings === baseServings) this.#servings = servings;
    }
    await this.#show();
  }

  /**
   * +suggestRecipes(RecipeFilter filter) List<RecipeMatch>
   * Every recipe that passes the filter, ranked against the whole kitchen, best first. The food picked to cook is read from cookPicks.
   */
  async suggestRecipes(filter) {
    return (await this.#rank(filter)).matches;
  }

  /** +generateAIRecipe(List<String> familyIds) Recipe */
  generateAIRecipe(familyIds) {
    throw new Error('Not built yet: RecipeController.generateAIRecipe');
  }

  /** +selectRecipe(String recipeId) Recipe · opens it at its own number of servings. The saved copy, else the source's; null when nobody has it */
  async selectRecipe(recipeId) {
    this.#recipe = await this.#findRecipe(recipeId);
    this.#servings = this.#recipe?.baseServings ?? null;
    if (this.#recipe) fillIn(this.#recipe, await this.#repository.loadInventory());
    return this.#recipe;
  }

  /** +changeServings(int servings) RecipeMatch · 1 to 12 people; shown on the page, and returned */
  async changeServings(servings) {
    if (!this.#recipe) return null;
    this.#servings = Math.max(MIN_SERVINGS, Math.min(MAX_SERVINGS, Math.round(servings)));
    return this.#showRecipe();
  }

  /**
   * +swapIngredient(String ingredientId, String itemId) void · use another item of the same family in the open recipe
   * No button calls it yet: the prototype has none, as a stand-in from the kitchen is used by itself.
   */
  async swapIngredient(ingredientId, itemId) {
    const ingredient = this.#recipe?.getIngredients().find((other) => other.ingredientId === ingredientId);
    const item = (await this.#repository.loadInventory()).catalogue.findItem(itemId);
    if (!ingredient || !item) return;
    ingredient.selectSubstitute(item);
    await this.#showRecipe();
  }

  /**
   * +saveRecipe(String recipeId) void · the heart: saves a full copy, or takes it out of Saved (the copy stays, with saved false).
   * Your own recipe has no heart: it is always kept, until it is deleted.
   * A second tap before the first is saved does nothing. Emits 'recipes:saved' { recipeId, saved }.
   */
  async saveRecipe(recipeId) {
    if (this.#saving) return;
    this.#saving = true;
    try {
      const recipe = this.#recipe?.recipeId === recipeId ? this.#recipe : await this.#findRecipe(recipeId);
      if (!recipe || recipe.isMine) return;
      recipe.setSaved(!recipe.saved);
      await this.#repository.saveRecipe(recipe);
      emit('recipes:saved', { recipeId, saved: recipe.saved });
    } finally {
      this.#saving = false;
    }
    await this.#show();
  }

  async #show() {
    if (!this.view) return;
    if (this.#screen === 'pick') await this.#showPicks();
    else if (this.#screen === 'ideas') await this.#showIdeas();
    else if (this.#screen === 'saved') await this.#showSaved();
    else if (this.#recipe) await this.#showRecipe();
  }

  async #showPicks() {
    const load = ++this.#load;
    const [store, locations, profile] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
    if (load !== this.#load) return; // a newer load is on its way
    const { filter } = recipeSession;
    filter.prioritisedFamilyIds = cookPicks.list();
    this.view.showFilters?.(filter, { screen: 'pick', tiles: pickTiles(store, namesOf(locations), today()), ...cardChoices(profile) });
  }

  async #showIdeas() {
    const load = ++this.#load;
    const { filter } = recipeSession;
    const { matches, onlySaved } = await this.#rank(filter);
    if (load !== this.#load) return;
    const best = matches.slice(0, IDEAS);
    const cards = cardsOf(best);
    const scene = {
      screen: 'ideas', cards, onlySaved,
      actions: { limitTime: (minutes) => this.#changeFilter(() => { filter.maxPreparationMinutes = minutes; }), clearFilters: () => this.#changeFilter(() => filter.clear()) },
    };
    this.view.showFilters?.(filter, scene);
    if (best.length && !best.some((match) => cards[match.matchId].ready)) this.view.showClosestMatches?.(best, scene);
    else this.view.showMatches?.(best, scene);
  }

  async #showSaved() {
    const load = ++this.#load;
    const tab = this.#tab;
    const [recipes, store] = await Promise.all([this.#recipesOn(tab), this.#repository.loadInventory()]);
    if (load !== this.#load) return;
    const ranking = this.#rankingOf(recipes, store);
    const matches = recipes.map((recipe) => ranking.matchRecipe(recipe, store, recipe.baseServings));
    this.view.showMatches?.(matches, {
      screen: 'saved', tab, cards: cardsOf(matches),
      actions: {
        openTab: (next) => this.#openTab(next),
        write: () => this.#openDraft({}),
        addLink: (text) => this.#addLink(text),
        open: (recipeId) => {
          const recipe = recipes.find((other) => other.recipeId === recipeId);
          return recipe.isMine && !isFinished(recipe) ? this.#openDraft({ recipeId }) : router.go('recipe', { recipeId });
        },
      },
    });
  }

  /** Saved: the ones with a heart. Mine: your own, finished or not. Everyone: other people's and your own public ones, then PanPan's */
  async #recipesOn(tab) {
    const kept = await this.#repository.loadSavedRecipes();
    if (tab !== 'everyone') return kept.filter((recipe) => recipe.isMine === (tab === 'mine'));
    const found = await Promise.all(this.#sources.map((source) => ask(source, () => source.listRecipes(new RecipeFilter()))));
    const all = [...kept.filter((recipe) => recipe.isMine && recipe.isPublic && isFinished(recipe)), ...found.flatMap((recipes) => recipes ?? [])];
    return [...all.filter((recipe) => recipe.creatorName), ...all.filter((recipe) => !recipe.creatorName)];
  }

  async #openTab(tab) {
    this.#tab = tab;
    await this.#show();
  }

  /** The recipe being made shows under Mine, so that is where Back comes out */
  #openDraft(params) {
    this.#tab = 'mine';
    return router.go('draft', params);
  }

  /** What is wrong with what was pasted, or null when it is a link: then the draft opens */
  #addLink(text) {
    const link = findLink(text);
    if (!link) return String(text).trim() ? 'That doesn’t look like a link' : 'Paste a link first';
    this.#openDraft({ link });
    return null;
  }

  /** Match the open recipe to the kitchen again and, when a screen is attached, show it */
  async #showRecipe() {
    const load = ++this.#load;
    const recipe = this.#recipe;
    const servings = this.#servings;
    const [store, locations, profile, list] = await Promise.all([
      this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID), this.#repository.loadShoppingList()]);
    const match = this.#rankingOf([recipe], store).matchRecipe(recipe, store, servings);
    if (!this.view || load !== this.#load) return match;
    this.view.showRecipe?.(recipe, {
      ...recipePage(match, { store, list, places: namesOf(locations), today: today() }),
      match, servings, minServings: MIN_SERVINGS, maxServings: MAX_SERVINGS, ...cardChoices(profile),
    });
    this.view.showAvailability?.(match);
    this.view.showCookwareStatus?.(recipe.getCookware());
    this.view.showScaledIngredients?.(recipe.getIngredients());
    this.view.showMissingActions?.();
    return match;
  }

  async #changeFilter(change) {
    change();
    await this.#show();
  }

  /** suggestRecipes, and whether only saved recipes could be ranked */
  async #rank(filter) {
    const [{ recipes, onlySaved }, store] = await Promise.all([this.#allRecipes(filter), this.#repository.loadInventory()]);
    filter.prioritisedFamilyIds = cookPicks.list();
    return { matches: this.#rankingOf(recipes, store).rank(store, filter), onlySaved };
  }

  /** What the sources have, then the saved ones they don't. One recipe per id: a saved copy takes the place of the source's */
  async #allRecipes(filter) {
    const [found, saved] = await Promise.all([
      Promise.all(this.#sources.map((source) => ask(source, () => source.listRecipes(filter)))), this.#repository.loadSavedRecipes()]);
    const byId = new Map(found.flatMap((recipes) => recipes ?? []).map((recipe) => [recipe.recipeId, recipe]));
    for (const recipe of saved.filter(isFinished)) byId.set(recipe.recipeId, recipe);
    return { recipes: [...byId.values()], onlySaved: found.every((recipes) => recipes === null) };
  }

  async #findRecipe(recipeId) {
    if (!recipeId) return null;
    const saved = (await this.#repository.loadSavedRecipes()).find((recipe) => recipe.recipeId === recipeId);
    if (saved) return saved;
    for (const source of this.#sources) {
      const recipe = await ask(source, () => source.getRecipe(recipeId));
      if (recipe) return recipe;
    }
    return null;
  }

  #rankingOf(recipes, store) {
    for (const recipe of recipes) fillIn(recipe, store);
    return new RecipeRankingService({ recipes, units: this.#units });
  }
}

/** What a source answers, or null when it can't be used or it fails: the other recipes still show */
async function ask(source, question) {
  try {
    return await source.isAvailable() ? await question() : null;
  } catch {
    return null;
  }
}

/** Give a recipe its foods and cookware from the kitchen, so it can be shown, scaled and cooked without loading them again */
function fillIn(recipe, store) {
  const matcher = new FoodMatchingService(store.catalogue);
  for (const ingredient of recipe.ingredients) {
    if (!ingredient.familyId) recognise(ingredient, matcher);
    ingredient.item = store.catalogue.findItem(ingredient.itemId) ?? null;
    ingredient.family = store.catalogue.findFamily(ingredient.familyId) ?? null;
  }
  recipe.cookware = recipe.cookwareIds.map((id) => store.cookware.find((item) => item.cookwareId === id)).filter(Boolean);
}

/** Typed words that name a food exactly ('250 ml milk') are that food, so the kitchen can be checked for it. A guess is left as words */
function recognise(ingredient, matcher) {
  const line = { printedName: ingredient.displayText };
  const item = matcher.matchLine(line);
  if (line.confidence === 1) Object.assign(ingredient, { itemId: item.itemId, familyId: item.familyId });
}

const namesOf = (locations) => Object.fromEntries(locations.map((location) => [location.locationId, location.locationName]));
const cardsOf = (matches) => Object.fromEntries(matches.map((match) => [match.matchId, recipeCard(match)]));
const cardChoices = (profile) => ({ showCards: profile?.foodCardsEnabled ?? true, showMacros: profile?.macroTrackingEnabled ?? true });
