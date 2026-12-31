/* CookingController «C» · diagram V4 · feature: cooking · status: built */
import { Controller } from '../../../../core/base/Controller.js';
import { router } from '../../../../core/router.js';
import { newId } from '../../../../core/util/ids.js';
import { NotificationService } from '../../../../shared/notifications/services/NotificationService.js';
import { InventoryController, keepMealPrep } from '../../../inventory/index.js';
import { heroIcons, iconOf, ingredientAmount, timeText } from '../../../recipes/index.js';
import { CookingSession } from '../models/CookingSession.js';
import { CookingTimer } from '../models/CookingTimer.js';
import { modes as allModes } from '../modes.js';
import { cookingSession } from '../services/cooking-session.js';

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> CookingSession (association) manages
 *   - - > InventoryController (dependency) deducts used ingredients
 *   - - > NotificationService (dependency) sends timer alerts
 *
 * One controller class for both cooking screens; each open screen has its own instance, and they share one session
 * (services/cooking-session.js). The route's params say which screen:
 *   { screen: 'modes', recipe, servings }   How to cook        showModes(modeIds, scene), showModeUnavailable
 *   { screen: 'steps' }                     Cook with phone    showStep(step, scene), showProgress, showStepIngredients, showTimer, showLogMealPrompt
 * The recipe travels in the params: V4 has no line from here to RecipeController or LocalRepository. With no recipe, or no session, the
 * screen goes back.
 *
 * The views' second argument, `scene`, is not on V4 (a change for the team to agree, as KitchenView's is):
 *   How to cook        { title, hero, meta, recipe, servings }
 *   Meal done          { tookFood, keepRest(portions, place) } · tookFood is false when nothing came out of the kitchen; keepRest puts what is left
 *                      in tubs in the 'fridge' or 'freezer' and gives how many. V4 has no operation for it
 *   Cook with phone    { title, amounts, timers, actions }
 *     amounts    { ingredientId: { icon, text } } for this number of people
 *     timers     the recipe's timers on its other steps, in step order: [{ timerId, stepNumber, status, remainingSeconds }]
 *     actions    { goToStep(stepNumber), pauseTimer(), resumeTimer(), cancelTimer() }: V4 has no operations for these; they call
 *                nextStep and previousStep of the session, and the CookingTimer's own pause, resume and cancel
 *
 * new CookingController()                                                the app's kitchen, notification engine and modes
 * new CookingController({ inventory, keepRest, engine, modes, hasRoute, now })   others (tests)
 */
export class CookingController extends Controller {
  #inventory;
  #keepRest;
  #engine;
  #modes;
  #hasRoute;
  #now;
  #screen = null;
  #tookFood = false;

  constructor({ inventory = new InventoryController(), keepRest = keepMealPrep, engine, modes = allModes, hasRoute = (name) => router.has(name), now } = {}) {
    super();
    this.#inventory = inventory;
    this.#keepRest = keepRest;
    this.#engine = engine;
    this.#modes = modes;
    this.#hasRoute = hasRoute;
    this.#now = now;
  }

  async enter({ screen = 'steps', recipe = null, servings = null } = {}) {
    this.#screen = screen;
    if (screen === 'modes') {
      if (recipe) this.#showModes(recipe, servings ?? recipe.baseServings);
      else router.backWhenIdle();
    } else if (isCooking(cookingSession.current)) this.#show();
    else router.backWhenIdle();
  }

  async resume() {
    if (this.#screen === 'steps') this.#show();
  }

  /**
   * +startPhoneCooking(Recipe recipe, int servings) CookingSession · opens Cook with phone at step 1
   * The same recipe, still being cooked, goes on in its session: at the step it was at, with its timers running. Another one ends, with its timers.
   */
  async startPhoneCooking(recipe, servings) {
    const open = isCooking(cookingSession.current) && cookingSession.current.recipeId === recipe.recipeId ? cookingSession.current : null;
    if (!open) cookingSession.stopTimers();
    const session = open ?? new CookingSession({ sessionId: newId('cook'), recipeId: recipe.recipeId, guidanceMode: 'phone' });
    Object.assign(session, { servings, currentStepIndex: open?.currentStepIndex ?? 0, status: 'active', recipe });
    // Called when a timer runs out, also after this controller's screen has closed
    cookingSession.begin(session, (timer) => new NotificationService({ engine: this.#engine }).sendTimerAlert(timer));
    await this.#modes.find((mode) => mode.id === 'phone').start(session);
    return session;
  }

  /** +nextStep() bool · false on the last step */
  nextStep() {
    return this.#move((session) => session.nextStep());
  }

  /** +previousStep() bool · false on the first step */
  previousStep() {
    return this.#move((session) => session.previousStep());
  }

  /** +startStepTimer() CookingTimer · a running timer for the step on screen; the one it has already, if that is still going. null when the step has no time */
  startStepTimer() {
    const session = cookingSession.current;
    const step = session?.getCurrentStep();
    if (!isCooking(session) || !step?.hasTimer()) return null;
    const going = timerOf(session, step);
    if (going && going.status !== 'done') return going;
    if (going) this.#drop(session, going);
    const timer = this.#newTimer(session, step);
    session.timers.push(timer);
    timer.start();
    cookingSession.changed(timer);
    this.#show();
    return timer;
  }

  /**
   * +completeSession(bool updateInventory) void · Done: what was used comes out of the kitchen, if asked, and the timers stop. A second tap while
   * that saves does nothing. When it can't be saved it throws, no food has gone, and the recipe goes on: Done can be tapped again.
   */
  async completeSession(updateInventory) {
    const session = cookingSession.current;
    if (!isCooking(session) || finishing.has(session)) return;
    finishing.add(session);
    try {
      this.#tookFood = updateInventory && await this.#inventory.consumeForRecipe(session);
      session.complete();
      if (cookingSession.current === session) cookingSession.stopTimers();
    } finally {
      finishing.delete(session);
    }
    if (cookingSession.current === session) this.#show();
  }

  /** +listModes() List<String> · the cooking modes that can run on this phone: those whose screen the app has, in registry order */
  listModes() {
    return this.#modes.filter((mode) => this.#hasRoute(mode.route)).map((mode) => mode.id);
  }

  #showModes(recipe, servings) {
    const ready = this.listModes();
    this.view?.showModes?.(ready, { title: recipe.title, hero: heroIcons(recipe), meta: `Serves ${servings} · ${timeText(recipe)}`, recipe, servings });
    for (const { id } of this.#modes) if (!ready.includes(id)) this.view?.showModeUnavailable?.(id);
  }

  #show() {
    const session = cookingSession.current;
    if (!this.view || !session) return;
    if (!isCooking(session)) {
      this.view.showLogMealPrompt?.(session, { tookFood: this.#tookFood, keepRest: (portions, place) => this.#keepRest(session, portions, place) });
      return;
    }
    const step = session.getCurrentStep();
    this.view.showStep?.(step, this.#sceneOf(session, step));
    this.view.showProgress?.(session.currentStepIndex + 1, session.recipe.steps.length);
    this.view.showStepIngredients?.(step.getIngredients());
    if (step.hasTimer()) this.view.showTimer?.(timerOf(session, step) ?? this.#newTimer(session, step));
  }

  #sceneOf(session, step) {
    const { recipe, servings } = session;
    const onTimer = (change) => () => {
      const timer = timerOf(session, session.getCurrentStep());
      if (!timer) return;
      change(timer);
      if (timer.status === 'cancelled') this.#drop(session, timer);
      cookingSession.changed(timer);
      this.#show();
    };
    return {
      title: recipe.title,
      amounts: Object.fromEntries(step.getIngredients().map((ingredient) =>
        [ingredient.ingredientId, { icon: iconOf(ingredient), text: ingredientAmount(ingredient, ingredient.getScaledGrams(recipe.baseServings, servings)) }])),
      timers: session.timers.filter((timer) => timer.stepId !== step.stepId).sort((a, b) => a.step.stepNumber - b.step.stepNumber)
        .map(({ timerId, step: { stepNumber }, status, remainingSeconds }) => ({ timerId, stepNumber, status, remainingSeconds })),
      actions: {
        goToStep: (stepNumber) => this.#move(() => {
          while (session.getCurrentStep().stepNumber < stepNumber && session.nextStep());
          while (session.getCurrentStep().stepNumber > stepNumber && session.previousStep());
          return true;
        }),
        pauseTimer: onTimer((timer) => timer.pause()),
        resumeTimer: onTimer((timer) => timer.resume()),
        cancelTimer: onTimer((timer) => timer.cancel()),
      },
    };
  }

  #move(move) {
    const session = cookingSession.current;
    const moved = isCooking(session) && move(session);
    if (moved) this.#show();
    return moved;
  }

  #newTimer(session, step) {
    const timer = new CookingTimer({ timerId: newId('timer'), durationSeconds: step.timerSeconds, sessionId: session.sessionId, stepId: step.stepId }, { now: this.#now });
    timer.step = step;
    return timer;
  }

  #drop(session, timer) {
    session.timers = session.timers.filter((other) => other !== timer);
  }
}

/** The sessions whose Done is being saved now. Every CookingController shares the session, so they share this too */
const finishing = new WeakSet();
const isCooking = (session) => Boolean(session) && session.status !== 'done';
const timerOf = (session, step) => session.timers.find((timer) => timer.stepId === step.stepId);
