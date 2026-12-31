/* ReelImportController «C» · diagram V2 · feature: recipes/reel-import · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';
import { ApiError } from '../../../../../core/data/api.js';
import { DATA_SOURCE } from '../../../../../core/data/config.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import { removeRecipe } from '../../../../../core/data/remove-recipe.js';
import { emit } from '../../../../../core/event-bus.js';
import { router as appRouter } from '../../../../../core/router.js';
import { newId } from '../../../../../core/util/ids.js';
import { AIRecipeService } from '../../../core/services/AIRecipeService.js';
import { isFinished, newRecipe } from '../../../core/services/own-recipes.js';
import { findLink, placeOf } from '../../../core/services/recipe-link.js';
import { ReelImport } from '../models/ReelImport.js';
import { NAME_MAX, TITLE_MAX, draftActions, draftScene, fillDraft, hasNoAmount, isEmpty, problemWith } from '../services/recipe-draft.js';
import { TranscriptionService } from '../services/TranscriptionService.js';

/** The one user: every account's profile has this id (shared/user/README.md) */
const USER_ID = 'user-1';
const orList = new Intl.ListFormat('en-GB', { type: 'disjunction' });
const NO_LINK = 'There was no link in what you shared. You can type the recipe in';

/**
 * Links on the diagram:
 *   ───> ReelImport (association) manages import
 *   - - > TranscriptionService (dependency) reads accessible video
 *   - - > AIRecipeService (dependency) extracts draft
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
 * A link is kept at once, in a private unfinished recipe under Mine. Then processVideo reads it, and the person checks what it found:
 * nothing it read is saved before they say so. When it can't be read (or in the demo, which has no backend) they fill it in themselves.
 * Not built: checkAvailability (Phase 7). What saves or reads is async.
 * services/recipe-draft.js works out what the screen shows and what its buttons change.
 *
 * new ReelImportController()                        the app's
 * new ReelImportController({ repository, router, ai, transcription })   others (tests)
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
  #ai;
  #transcription;
  /** The AI could read its link: there is one, and an AI */
  #canRead = false;
  /** The ReelImport that is being read now */
  #reading = null;
  /** What to know about what was read */
  #note = null;

  constructor({ repository: repo = repository, router = appRouter, ai = new AIRecipeService(), transcription = new TranscriptionService() } = {}) {
    super();
    this.#repository = repo;
    this.#router = router;
    this.#ai = ai;
    this.#transcription = transcription;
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
    this.#draft ??= newRecipe();
    this.#canRead = Boolean(findLink(this.#draft.sourceUrl)) && isEmpty(this.#draft) && await this.#ai.isAvailable();
    this.editDraft(this.#draft);
    if (this.#import?.status === 'failed') this.#showFailure();
    else if (this.#import && this.#canRead) this.#read(this.#import); // not awaited: the screen is there meanwhile
    else if (this.#import) this.view?.showShareConfirmation(this.#import);
  }

  /** +startShareImport(String sharedUrl) ReelImport · apps share words around the link, so the link is looked for */
  async startShareImport(sharedUrl) {
    return this.#start(sharedUrl, 'share');
  }

  /** +startLinkImport(String sourceUrl) ReelImport */
  async startLinkImport(sourceUrl) {
    return this.#start(sourceUrl, 'paste');
  }

  /**
   * +processVideo(ReelImport reelImport) Recipe · what its page or post says, not saved. A video is only watched when the caption isn't a
   * whole recipe, as that takes longer and costs more. Throws an ApiError whose message can be shown.
   */
  async processVideo(reelImport) {
    const progress = (stage) => { if (this.#reading === reelImport) this.view?.showProgress(stage); };
    progress('Opening the link…');
    await this.#transcription.fetchAccessibleContent(reelImport);
    const caption = this.#transcription.extractCaption(reelImport);
    let recipe = null;
    let problem = null;
    if (caption) {
      progress('Reading the recipe…');
      try {
        recipe = await this.#ai.extractRecipeDraft([], caption);
      } catch (error) {
        if (error.status !== 422) throw error;
        problem = error; // no recipe in the words: it may be in the video
      }
      if (recipe && isFinished(recipe)) return recipe;
    }
    progress(reelImport.platform === 'website' ? 'Reading the recipe…' : 'Watching the video. This can take a minute…');
    try {
      reelImport.evidence = [...await this.#transcription.transcribeAudio(reelImport), ...await this.#transcription.extractOnScreenText(reelImport)];
      if (reelImport.evidence.length) return await this.#ai.extractRecipeDraft(reelImport.getEvidence(), caption);
    } catch (error) {
      if (error.status === undefined) throw error; // a fault in the app
      problem = error;
    }
    if (recipe) return recipe; // half of it is better than nothing
    throw problem ?? new ApiError('PanPan found no recipe there', 422);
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

  /** +retryImport(String importId) void · reads the open import's link again */
  async retryImport(importId) {
    if (this.#import?.importId === importId && this.#canRead && !this.#reading && isEmpty(this.#draft)) await this.#read(this.#import);
  }

  /** Reads a link and shows what it found, to be checked. The person can stop it, and leave */
  async #read(reelImport) {
    this.#reading = reelImport;
    this.#note = null;
    this.#show();
    let read = null;
    try {
      read = await this.processVideo(reelImport);
    } catch (error) {
      if (this.#reading !== reelImport) return;
      this.#reading = null;
      if (error.status === undefined) {
        this.#show();
        throw error;
      }
      reelImport.markFailed(error.message);
      this.#show();
      this.#showFailure();
      return;
    }
    if (this.#reading !== reelImport) return;
    this.#reading = null;
    reelImport.markForReview();
    const missing = this.#ai.validateRecipe(read);
    this.#note = `PanPan read this for you. Check it before you save it.${missing.length ? ` It doesn’t say ${orList.format(missing)}.` : ''}`;
    fillDraft(this.#draft, read);
    this.#changed = true;
    this.editDraft(this.#draft);
  }

  #showFailure() {
    this.view?.showImportFailure(this.#import.failureReason);
    this.view?.showManualEntryOption();
  }

  /** "Read it for me": also for a link that was kept another day */
  async #readAgain() {
    this.#import ??= await this.startLinkImport(this.#draft.sourceUrl);
    await this.retryImport(this.#import.importId);
  }

  #stopReading() {
    this.#reading = null;
    this.#show();
    this.view?.showManualEntryOption();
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
      reading: Boolean(this.#reading), canRead: this.#canRead && isEmpty(this.#draft), note: this.#note,
      actions: {
        ...draftActions({ draft: () => this.#draft, catalogue: this.#catalogue, setName: (name) => { this.#name = name; }, changed: () => { this.#changed = true; this.#show(); } }),
        save: () => this.#save(), keep: (home) => this.#keep(home), leave: (home) => this.#leave(home), remove: () => this.#remove(),
        read: () => this.#readAgain(), stopReading: () => this.#stopReading(),
      },
    });
    this.view.showMissingQuantityPrompt(this.#draft.ingredients.filter(hasNoAmount));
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
  async #keep(home) {
    if (problemWith(this.#draft, this.#name)) this.#draft.isPublic = false;
    const done = await this.#store(this.#draft);
    this.#show();
    if (done) await this.#leave(home);
  }

  /** To the screen before, or Home when the title was tapped */
  #leave(home) {
    return home ? this.#router.backTo('home') : this.#router.back();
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
