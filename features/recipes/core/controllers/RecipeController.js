/* RecipeController «C» · diagram V2 · feature: recipes · status: built */
import { Controller } from '../../../../core/base/Controller.js';
import { repository } from '../../../../core/data/LocalRepository.js';
import { ApiError } from '../../../../core/data/api.js';
import { DATA_SOURCE } from '../../../../core/data/config.js';
import { emit } from '../../../../core/event-bus.js';
import { router } from '../../../../core/router.js';
import { today } from '../../../../core/util/dates.js';
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { cookPicks } from '../../../inventory/index.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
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
/** "Make something up" uses at most this many of the picked foods first or, with none picked, the ones that go off soonest (the prototype's makeUp) */
const MOST_PICKED = 8;
const SOONEST = 2;
/** How many of them PanPan tosses while the recipes are made */
const MOST_TOSSED = 4;
/** How many turned-down recipes are remembered: the newest */
const MOST_TURNED_DOWN = 20;
/** The demo has no backend, so there its recipes are canned */
const MOCK = DATA_SOURCE !== 'database';
/** The stepper on the recipe page */
const MIN_SERVINGS = 1;
const MAX_SERVINGS = 12;

/**
 * Links on the diagram:
 *   - - > RecipeRankingService (dependency) ranks recipes
 *   - - > RecipeDatabase (dependency) fetches recipes · through the 'database' source (core/sources.js)
 *   - - > AIRecipeService (dependency) generates recipes
 *   - - > LocalRepository (dependency) saves recipes
 *
 * One controller class for every recipe screen; each open screen has its own instance. The route's params say which:
 *   { screen: 'pick' }    What Do I Cook?      showFilters(filter, scene)
 *   { screen: 'ideas' }   Recipe ideas         showFilters, then showMatches or showClosestMatches(matches, scene)
 *     make: true          "What do I cook?": the three are asked for at once, unless the ones there were made for the same foods and time
 *   { screen: 'saved' }   Recipes (Browse)     showMatches(matches, scene), for one of its tabs: 'saved', 'mine' or 'everyone'
 *   { recipeId }          the Recipe page      showRecipe(recipe, scene) and the other show methods of RecipeDetailView
 * Every operation is async, as the data is. generateAIRecipe gives a list of up to three to pick from, where V4 says one Recipe. They are kept
 * in recipeSession, not saved: while they fit the picked foods and the time they take the place of the ideas ("picks").
 * Asking for others keeps the ones that weren't opened in the profile's recipeTurnedDown, for Gemini. Nothing else counts as turning down.
 * A recipe the person made (isMine) is kept with the saved ones. It is changed on the 'draft' screen (ReelImportController).
 * A saved recipe is a full copy. It is used instead of the source's one, and is all there is when no source can be reached (UC3).
 *
 * The views' second argument, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is). recipe-scenes.js works it out:
 *   pick    { screen, tiles, showCards, showMacros }
 *   ideas   { screen, cards, onlySaved, mock, picks, busy, making, actions: { limitTime(minutes), clearFilters(), makeUp(), others(reason), backToIdeas() } }
 *           picks: the cards are the three to pick from. mock: the demo's are canned. busy: they are being made; then there are no cards
 *           and no actions, and making is { since, icons }: when they were asked for, and the icon names of the foods sent (at most 4)
 *           others(reason): three others; reason is 'mix', 'long', 'taste' or null
 *   saved   { screen, tab, onlyReady, closest, cards, actions: { openTab(tab), toggleReady(), write(), addLink(text), open(recipeId) } }
 *           onlyReady: "What have I got ingredients for?" is on: only the tab's finished recipes with enough of everything, ranked with an
 *           empty RecipeFilter (picks don't count, food going off first). closest: none has everything, so these are the best three
 *   recipe  recipePage()'s fields, and { mock, match, servings, minServings, maxServings, showCards, showMacros }
 * Views call resume() when the kitchen, the list or the saved recipes change.
 *
 * new RecipeController()                                  the app's repository and the registered sources
 * new RecipeController({ repository, sources, units, ai })    others (tests)
 */
export class RecipeController extends Controller {
  #repository;
  #sources;
  #units;
  #ai;
  #waitingFor = null;
  #screen = null;
  #tab = 'everyone';
  #onlyReady = false;
  #recipe = null;
  #servings = null;
  #saving = false;
  #load = 0;

  constructor({ repository: repo = repository, sources = allSources, units = new UnitConversionService(), ai = new AIRecipeService() } = {}) {
    super();
    this.#repository = repo;
    this.#sources = sources;
    this.#units = units;
    this.#ai = ai;
  }

  /**
   * The screen opens. A recipe nobody has (any more) goes back to where it was opened from. With make ("What do I cook?") the AI is asked
   * without waiting for it, so the screen opens on the loading picture
   */
  async enter({ screen = 'recipe', recipeId = null, make = false } = {}) {
    this.#screen = screen;
    if (screen === 'ideas' && make && recipeSession.picks?.madeFor !== whatIsAsked()) this.generateAIRecipe(cookPicks.list());
    if (screen === 'recipe' && !await this.selectRecipe(recipeId)) {
      router.backWhenIdle();
      return;
    }
    await this.#show();
  }

  /** Back on top, or something the screen shows has changed: show it as it is now (it never asks the AI). Your own recipe may have been changed or deleted */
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

  /**
   * +generateAIRecipe(List<String> familyIds) List<Recipe> · "Make something up": up to three recipes to pick from. familyIds are the picked
   * foods; with none it uses what goes off soonest. Asked again while it works, it waits for the same ones. When it fails the screen says so,
   * the ideas stay, and it gives none.
   */
  async generateAIRecipe(familyIds) {
    return this.#ask(() => this.#makeUp(familyIds));
  }

  /** +selectRecipe(String recipeId) Recipe · opens it at its own number of servings. The saved copy, else the source's; null when nobody has it */
  async selectRecipe(recipeId) {
    this.#recipe = await this.#findRecipe(recipeId);
    recipeSession.open(recipeId);
    await this.#takeBack(recipeId);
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
    const { filter, running, runningFor } = recipeSession;
    if (running && runningFor === whatIsAsked()) { // one for other foods is never shown: neither its picture, nor what comes of it
      this.#waitFor(running); // it may have been started before this screen was opened (again)
      await this.#showMaking(load);
      return;
    }
    // Made for other foods or another time: they don't fit now, but are kept, so they are back when the filter or the food is
    const picks = recipeSession.picks?.madeFor === whatIsAsked() ? recipeSession.picks.recipes : null;
    const { matches, onlySaved } = picks ? { matches: await this.#matchesOf(picks), onlySaved: false } : await this.#rank(filter);
    if (load !== this.#load || !this.view) return;
    const best = matches.slice(0, IDEAS);
    const scene = {
      screen: 'ideas', cards: cardsOf(best, { withTime: Boolean(picks) }), onlySaved, mock: MOCK, picks: Boolean(picks), busy: false,
      actions: {
        limitTime: (minutes) => this.#changeFilter(() => { filter.maxPreparationMinutes = minutes; }), clearFilters: () => this.#changeFilter(() => filter.clear()),
        makeUp: () => this.generateAIRecipe(cookPicks.list()),
        others: (reason) => this.#others(reason),
        backToIdeas: () => this.#changeFilter(() => { recipeSession.picks = null; }),
      },
    };
    this.view.showFilters?.(filter, scene);
    if (picks) this.view.showMatches?.(best, scene);
    else if (best.length && !best.some((match) => match.isFullyAvailable())) this.view.showClosestMatches?.(best, scene);
    else this.view.showMatches?.(best, scene);
  }

  /** While the recipes are being made: nothing is ranked, and the screen shows the foods that were sent */
  async #showMaking(load) {
    const store = await this.#repository.loadInventory();
    if (load !== this.#load || !this.view) return;
    const making = { since: recipeSession.runningSince, icons: foodsFor(store, cookPicks.list()).slice(0, MOST_TOSSED).map((family) => family.iconName) };
    this.view.showMatches?.([], { screen: 'ideas', cards: {}, mock: MOCK, picks: false, busy: true, making, actions: {} });
  }

  /**
   * One question at a time: asked again for the same foods and time while it works, it waits for the same answer. For others it waits for
   * the one that runs (it can't be stopped), then asks; when others again are asked for meanwhile, the one in between is skipped
   */
  async #ask(question) {
    const { running, runningFor } = recipeSession;
    const asked = whatIsAsked();
    if (!running || runningFor !== asked) {
      const mine = (running ? running.catch(() => {}).then(() => (recipeSession.running === mine ? question() : [])) : question())
        .finally(() => { if (recipeSession.running === mine) recipeSession.running = null; });
      Object.assign(recipeSession, { running: mine, runningFor: asked, runningSince: Date.now() });
    }
    const made = this.#waitFor(recipeSession.running);
    await this.#show();
    return made;
  }

  /** "Show me 3 others": the backend reads what was turned down, so that is saved first */
  #others(reason) {
    return this.#ask(async () => {
      await this.#turnDown(reason);
      return this.#makeUp(cookPicks.list());
    });
  }

  /** Keeps the shown recipes that weren't opened. Trying again after an error replaces what was kept the first time: it is one refresh */
  async #turnDown(reason) {
    const { picks, opened } = recipeSession;
    if (!picks) return;
    const at = picks.turnedDown?.at ?? new Date().toISOString();
    picks.turnedDown = { reason, at };
    const rows = picks.recipes.filter((recipe) => !opened.has(recipe.recipeId)).map((recipe) => ({
      title: recipe.title, familyIds: [...new Set(recipe.ingredients.map((ingredient) => ingredient.familyId))],
      minutes: recipe.preparationMinutes + recipe.cookingMinutes, reason, at,
    }));
    const profile = await this.#repository.loadUserProfile(USER_ID);
    profile.recipeTurnedDown = [...profile.recipeTurnedDown.filter((row) => row.at !== at), ...rows].slice(-MOST_TURNED_DOWN);
    await this.#repository.saveUserProfile(profile);
  }

  /** Others were asked for, that failed, and then this one was opened after all: it isn't turned down any more */
  async #takeBack(recipeId) {
    const { picks } = recipeSession;
    const recipe = picks?.turnedDown && picks.recipes.find((other) => other.recipeId === recipeId);
    if (!recipe) return;
    try {
      const profile = await this.#repository.loadUserProfile(USER_ID);
      const left = profile.recipeTurnedDown.filter((row) => row.at !== picks.turnedDown.at || row.title !== recipe.title);
      if (left.length === profile.recipeTurnedDown.length) return;
      profile.recipeTurnedDown = left;
      await this.#repository.saveUserProfile(profile);
    } catch {
      // The recipe opens all the same; the app has said that it wasn't saved
    }
  }

  /** Makes the three, for the foods picked and the time chosen now */
  async #makeUp(familyIds) {
    const madeFor = whatIsAsked();
    const store = await this.#repository.loadInventory();
    const families = foodsFor(store, familyIds);
    if (!families.length) throw new ApiError('There’s no food to cook with yet', 422);
    const recipes = await this.#ai.generateRecipe(families, store.cookware.filter((item) => item.owned), recipeSession.filter);
    recipeSession.picks = { recipes, madeFor };
    return recipes;
  }

  /** Shows what comes of the recipes being made, once on each screen. Nothing opens by itself */
  async #waitFor(running) {
    if (this.#waitingFor === running) return running.catch(() => []);
    this.#waitingFor = running;
    try {
      const recipes = await running;
      await this.#show();
      return recipes;
    } catch (why) {
      if (why?.status === undefined) console.error(why); // a fault in the app, not the connection
      await this.#show();
      this.view?.showAIUnavailableMessage?.(why);
      return [];
    }
  }

  /** The recipes in their own order, each matched to the kitchen for the people it is written for */
  async #matchesOf(recipes) {
    const store = await this.#repository.loadInventory();
    const ranking = this.#rankingOf(recipes, store);
    return recipes.map((recipe) => ranking.matchRecipe(recipe, store, recipe.baseServings));
  }

  async #showSaved() {
    const load = ++this.#load;
    const tab = this.#tab;
    const onlyReady = this.#onlyReady;
    const recipes = await this.#recipesOn(tab);
    const { matches, closest } = onlyReady ? await this.#readyOf(recipes) : { matches: await this.#matchesOf(recipes), closest: false };
    if (load !== this.#load) return;
    this.view.showMatches?.(matches, {
      screen: 'saved', tab, onlyReady, closest, cards: cardsOf(matches),
      actions: {
        openTab: (next) => this.#openTab(next),
        toggleReady: () => this.#toggleReady(),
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
    // What the AI made up for you is nobody else's: it is on Recipe ideas, and under Saved with a heart
    const theirs = found.flatMap((recipes) => recipes ?? []).filter((recipe) => recipe.sourceType !== 'generated');
    const all = [...kept.filter((recipe) => recipe.isMine && recipe.isPublic && isFinished(recipe)), ...theirs];
    return [...all.filter((recipe) => recipe.creatorName), ...all.filter((recipe) => !recipe.creatorName)];
  }

  async #openTab(tab) {
    this.#tab = tab;
    await this.#show();
  }

  async #toggleReady() {
    this.#onlyReady = !this.#onlyReady;
    await this.#show();
  }

  /**
   * "What have I got ingredients for?": the finished ones with enough of every ingredient, best first (cookware you don't own goes lower).
   * With none, the best three and closest. With no finished recipe at all, none: the tab says what to do
   */
  async #readyOf(recipes) {
    const store = await this.#repository.loadInventory();
    const ranked = this.#rankingOf(recipes.filter(isFinished), store).rank(store, new RecipeFilter());
    const ready = ranked.filter((match) => match.isFullyAvailable());
    return ready.length || !ranked.length ? { matches: ready, closest: false } : { matches: ranked.slice(0, IDEAS), closest: true };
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
      mock: MOCK, match, servings, minServings: MIN_SERVINGS, maxServings: MAX_SERVINGS, ...cardChoices(profile),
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

/** The foods "Make something up" sends: the picked ones you can still use, at most 8, or with none the 2 that go off soonest */
function foodsFor(store, familyIds) {
  const usable = pickTiles(store, {}, today()).map((tile) => tile.familyId); // soonest first
  const picked = familyIds.filter((familyId) => usable.includes(familyId)).slice(0, MOST_PICKED);
  return (picked.length ? picked : usable.slice(0, SOONEST)).map((familyId) => store.catalogue.findFamily(familyId));
}

/** Give a recipe its foods and cookware from the kitchen, so it can be shown, scaled and cooked without loading them again */
function fillIn(recipe, store) {
  for (const ingredient of recipe.ingredients) {
    ingredient.item = store.catalogue.findItem(ingredient.itemId) ?? null;
    ingredient.family = store.catalogue.findFamily(ingredient.familyId) ?? null;
  }
  recipe.cookware = recipe.cookwareIds.map((id) => store.cookware.find((item) => item.cookwareId === id)).filter(Boolean);
}

const namesOf = (locations) => Object.fromEntries(locations.map((location) => [location.locationId, location.locationName]));
const cardsOf = (matches, options) => Object.fromEntries(matches.map((match) => [match.matchId, recipeCard(match, options)]));
/** What "Make something up" would be asked now, to compare: the foods picked and the time */
const whatIsAsked = () => JSON.stringify([[...cookPicks.list()].sort(), recipeSession.filter.maxPreparationMinutes]);
const cardChoices = (profile) => ({ showCards: profile?.foodCardsEnabled ?? true, showMacros: profile?.macroTrackingEnabled ?? true });
