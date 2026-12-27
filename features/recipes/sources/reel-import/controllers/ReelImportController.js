/* ReelImportController «C» · diagram V2 · feature: recipes/reel-import · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';
import { DATA_SOURCE } from '../../../../../core/data/config.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import { removeRecipe } from '../../../../../core/data/remove-recipe.js';
import { emit } from '../../../../../core/event-bus.js';
import { router as appRouter } from '../../../../../core/router.js';
import { newId } from '../../../../../core/util/ids.js';
import { isFinished, newRecipe } from '../../../core/services/own-recipes.js';
import { findLink, placeOf } from '../../../core/services/recipe-link.js';
import { ReelImport } from '../models/ReelImport.js';
import { NAME_MAX, TITLE_MAX, draftActions, draftScene, problemWith } from '../services/recipe-draft.js';

/** The one user: every account's profile has this id (shared/user/README.md) */
const USER_ID = 'user-1';
const NO_LINK = 'There was no link in what you shared. You can type the recipe in';

/**
 * Links on the diagram:
 *   ───> ReelImport (association) manages import
 *   - - > TranscriptionService (dependency) reads accessible video · Phase 7
 *   - - > AIRecipeService (dependency) extracts draft · Phase 7
 *   - - > FoodMatchingService (dependency) finds ingredient candidates · Phase 7
 *   - - > InventoryController (dependency) loads current stock · Phase 7
 *   - - > RecipeRankingService (dependency) checks selected servings · Phase 7
 *   - - > LocalRepository (dependency) saves confirmed recipe
 *
 * The 'draft' screen, for every recipe a person makes themselves. The route's params say how it starts:
 *   {}                         a new one, typed in
 *   { link }                   from a link pasted on Saved
 *   { link, title, method: 'share' }   from another app's Share menu: link is the text that was shared
 *   { recipeId }               one of their own again, finished or not
 * Nothing reads the video or the page yet (processVideo): the link is kept at once, in a private unfinished recipe under Mine, and the
 * person fills in the rest. Built: startShareImport, startLinkImport, editDraft, confirmRecipe. The first two are async, as saving is.
 * services/recipe-draft.js works out what the screen shows and what its buttons change.
 *
 * new ReelImportController()                        the app's
 * new ReelImportController({ repository, router })   others (tests)
 */
export class ReelImportController extends Controller {
  #repository;
  #router;
  #draft = null;
  #import = null;
  #catalogue = null;
  #name = '';
  /** It is in the account already, so it can be deleted */
  #stored = false;
  /** It could be cooked when it was opened: its page is under this screen */
  #wasFinished = false;
  #changed = false;
  #saving = false;

  constructor({ repository: repo = repository, router = appRouter } = {}) {
    super();
    this.#repository = repo;
    this.#router = router;
  }

  async enter({ recipeId = null, link = null, title = '', method = 'paste' } = {}) {
    const [catalogue, profile] = await Promise.all([this.#repository.loadCatalogue(), this.#repository.loadUserProfile(USER_ID)]);
    this.#catalogue = catalogue;
    this.#name = profile?.displayName ?? '';
    if (recipeId) {
      const recipe = (await this.#ownRecipes()).find((own) => own.recipeId === recipeId);
      if (!recipe) {
        this.#router.backWhenIdle();
        return;
      }
      this.#open(recipe, { stored: true });
    } else if (link !== null) {
      this.#import = await (method === 'share' ? this.startShareImport(link) : this.startLinkImport(link));
      if (this.#import.status !== 'failed') await this.#keepLink(title);
    }
    this.editDraft(this.#draft ?? newRecipe());
    if (this.#import?.status === 'failed') {
      this.view?.showImportFailure(this.#import.failureReason);
      this.view?.showManualEntryOption();
    } else if (this.#import) this.view?.showShareConfirmation(this.#import);
  }

  /** +startShareImport(String sharedUrl) ReelImport · apps share words around the link, so the link is looked for */
  async startShareImport(sharedUrl) {
    return this.#start(sharedUrl, 'share');
  }

  /** +startLinkImport(String sourceUrl) ReelImport */
  async startLinkImport(sourceUrl) {
    return this.#start(sourceUrl, 'paste');
  }

  /** +processVideo(ReelImport reelImport) Recipe */
  processVideo(reelImport) {
    throw new Error('Not built yet: ReelImportController.processVideo');
  }

  /** +editDraft(Recipe draft) void · shows it, to check or fill in */
  editDraft(draft) {
    this.#draft = draft;
    draft.steps = draft.getSteps(); // in step order
    for (const ingredient of draft.ingredients) {
      ingredient.item = this.#catalogue.findItem(ingredient.itemId);
      ingredient.family = this.#catalogue.findFamily(ingredient.familyId);
    }
    this.#show();
  }

  /**
   * +confirmRecipe(ReelImport reelImport, Recipe draft) bool · saves a finished recipe. False when something is missing or it couldn't be saved.
   * reelImport is null when it didn't come from a link.
   */
  async confirmRecipe(reelImport, draft) {
    if (problemWith(draft, this.#name)) return false;
    draft.title = draft.title?.trim() || 'My recipe';
    if (!await this.#store(draft)) return false;
    reelImport?.markConfirmed();
    return true;
  }

  /** +checkAvailability(Recipe recipe, int servings) RecipeMatch */
  checkAvailability(recipe, servings) {
    throw new Error('Not built yet: ReelImportController.checkAvailability');
  }

  /** +retryImport(String importId) void */
  retryImport(importId) {
    throw new Error('Not built yet: ReelImportController.retryImport');
  }

  #start(text, importMethod) {
    const reelImport = new ReelImport({ importId: newId('import'), importMethod, sourceUrl: findLink(text), status: 'new' });
    if (reelImport.detectPlatform()) reelImport.markForReview();
    else reelImport.markFailed(NO_LINK);
    return reelImport;
  }

  #open(recipe, { stored }) {
    this.#draft = recipe;
    this.#stored = stored;
    this.#wasFinished = stored && isFinished(recipe);
  }

  /** The recipe for the import's link: the one there is, or a new one, saved at once so the link isn't lost */
  async #keepLink(title) {
    const { sourceUrl, platform } = this.#import;
    const known = (await this.#ownRecipes()).find((own) => own.sourceUrl === sourceUrl);
    if (known) this.#open(known, { stored: true });
    else {
      // A website shares its page's title: 'Easy pancakes recipe | Good Food'
      const name = findLink(title) ? '' : title.split(/ [|–—-] /)[0].trim().slice(0, TITLE_MAX);
      const recipe = newRecipe({ sourceUrl, sourceType: platform, title: name || null });
      this.#open(recipe, { stored: false });
      this.#changed = !await this.#store(recipe);
    }
    this.#import.recipeId = this.#draft.recipeId;
  }

  async #ownRecipes() {
    return (await this.#repository.loadSavedRecipes()).filter((recipe) => recipe.isMine);
  }

  /** Save it as it is. The name is saved first: the backend shows it from the profile. False when it couldn't be (core/app.js has said so) */
  async #store(draft) {
    if (this.#saving) return false;
    this.#saving = true;
    this.#show();
    try {
      const name = this.#name.trim().slice(0, NAME_MAX);
      if (draft.isPublic) {
        const profile = await this.#repository.loadUserProfile(USER_ID);
        if (profile.displayName !== name) {
          profile.displayName = name;
          await this.#repository.saveUserProfile(profile);
        }
        draft.creatorName = name;
      }
      // Empty steps go, and the rest are numbered again. The draft on screen keeps its own until it is saved
      const written = draft.steps.filter((step) => step.instruction?.trim());
      written.forEach((step, i) => Object.assign(step, { instruction: step.instruction.trim(), stepNumber: i + 1 }));
      const before = draft.steps;
      draft.steps = written;
      try {
        await this.#repository.saveRecipe(draft);
      } catch (error) {
        draft.steps = before;
        throw error;
      }
      this.#stored = true;
      this.#changed = false;
      emit('recipes:saved', { recipeId: draft.recipeId, saved: true });
      return true;
    } catch (error) {
      if (error.status === undefined) throw error; // a fault in the app, not the connection
      return false;
    } finally {
      this.#saving = false;
    }
  }

  #show() {
    if (!this.view || !this.#draft) return;
    const link = findLink(this.#draft.sourceUrl);
    this.view.showRecipeEditor(this.#draft, {
      ...draftScene(this.#draft, this.#name),
      link, from: link && placeOf(link), stored: this.#stored, saving: this.#saving, changed: this.#changed, demo: DATA_SOURCE !== 'database',
      actions: {
        ...draftActions({ draft: () => this.#draft, catalogue: this.#catalogue, setName: (name) => { this.#name = name; }, changed: () => { this.#changed = true; this.#show(); } }),
        save: () => this.#save(), keep: () => this.#keep(), leave: () => this.#router.back(), remove: () => this.#remove(),
      },
    });
    this.view.showMissingQuantityPrompt(this.#draft.ingredients.filter((ingredient) => ingredient.item && !ingredient.quantityKnown));
  }

  /** Save recipe: on to its page, which is under this screen already when it was opened from there */
  async #save() {
    const done = await this.confirmRecipe(this.#import, this.#draft);
    this.#show();
    if (!done) return;
    if (this.#wasFinished && this.#router.stack.at(-2) === 'recipe') await this.#router.back();
    else await this.#router.go('recipe', { recipeId: this.#draft.recipeId }, { replace: true });
  }

  /** Back, and "Keep": as it is, to finish later. What can't be shown to others yet is private */
  async #keep() {
    if (problemWith(this.#draft, this.#name)) this.#draft.isPublic = false;
    const done = await this.#store(this.#draft);
    this.#show();
    if (done) await this.#router.back();
  }

  async #remove() {
    const { recipeId } = this.#draft;
    try {
      await removeRecipe(this.#repository, recipeId);
    } catch (error) {
      if (error.status === undefined) throw error;
      return; // core/app.js has said it couldn't be saved
    }
    emit('recipes:saved', { recipeId, saved: false });
    await this.#router.back();
  }
}
