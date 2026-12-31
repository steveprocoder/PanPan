/* LabelScanController «C» · diagram V3 · feature: ocr/nutrition-label · status: built */
import { Controller } from '../../../../../core/base/Controller.js';
import { repository as appRepository } from '../../../../../core/data/LocalRepository.js';
import { emit, on } from '../../../../../core/event-bus.js';
import { router } from '../../../../../core/router.js';
import { MacroController, NUTRITION_FIELDS, NutritionDatabase, NutritionService, ownNutrition } from '../../../../macros/index.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { NutritionLabelParser } from '../services/NutritionLabelParser.js';
import { numbersOf, numbersScene, profileFrom, valuesFrom, withPortion, withValue } from '../services/food-numbers.js';
import { labelDetails } from '../services/label-details.js';

/** The numbers of a NutritionProfile that mean something, in the order of the event */
const VALUES = Object.values(NUTRITION_FIELDS);

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   - - > OCRService (dependency) reads image
 *   - - > NutritionLabelParser (dependency) parses text
 *   - - > FoodCatalogue (dependency) attaches profile to food
 *   - - > MacroController (dependency) logs scanned food
 *
 * The controller of two screens; the route's params say which:
 *   Scan label, Scan food   { mode: 'label', itemId } the label of a food in the kitchen, opened by Food macros. { mode: 'food' } a packaged
 *                           food, opened by My Macros. A label that was read is announced as 'ocr:label-read' and the screen closes
 *   Food macros             { mode: 'review', itemId } what one portion of a food holds, changed by hand or by its label. It hears that event
 *
 * 'ocr:label-read' { mode, itemId, name, unit, servingGrams, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g, mock }: what the
 * label didn't give is null. itemId is the food it was scanned for or, for a packaged food, the one in the catalogue it is most like.
 * name and unit ('bar') are a packaged food's. mock: the mock engine made it up.
 *
 * A food's own numbers are kept until the app reloads: V4's LocalRepository has no operation to save them (see own-nutrition.js in macros).
 * Saving them emits 'macros:numbers-changed' { itemId }: the kitchen shows its food card again.
 * The views' extra `scene` argument is not on V4 (a change for the team to agree).
 *
 * new LabelScanController()                                          the app's OCR engine, data and nutrition source
 * new LabelScanController({ ocr, parser, repository, router })       others (tests)
 */
export class LabelScanController extends Controller {
  #ocr;
  #parser;
  #repository;
  #router;
  #nutrition = new NutritionService();
  #mode = 'label';
  #itemId = null;
  #details = {};
  #servingGrams = null;
  /** Food macros: the food, its family, and its numbers as they are on the screen */
  #item = null;
  #family = null;
  #numbers = null;
  #stop = null;

  constructor({ ocr = new OCRService(), parser = new NutritionLabelParser(), repository = appRepository, router: screens = router } = {}) {
    super();
    this.#ocr = ocr;
    this.#parser = parser;
    this.#repository = repository;
    this.#router = screens;
  }

  /** A scan screen opens: say what is scanned (the title and hint follow) and start the camera. Or Food macros opens, on one food */
  async enter({ mode = 'label', itemId = null } = {}) {
    if (mode === 'review') {
      await this.#openFood(itemId);
      return;
    }
    this.#mode = mode === 'food' ? 'food' : 'label';
    this.#itemId = this.#mode === 'label' ? itemId : null;
    await this.view?.showCameraPreview?.({ mock: this.#isMock(), mode: this.#mode, itemId: this.#itemId });
  }

  leave() {
    this.#stop?.();
    this.#stop = null;
  }

  /**
   * +captureLabel(String imagePath) NutritionProfile
   * Reads the picture and its label, per 100 g. Null (the view says why) when the picture can't be read or there is no nutrition
   * on it; otherwise announces what was read, even if some values are missing (findMissingValues says which).
   */
  async captureLabel(imagePath) {
    if (!this.#ocr.isReadable(await this.#ocr.imageQuality(imagePath))) {
      this.view?.showRetakeMessage?.();
      return null;
    }
    const text = await this.#ocr.readText(imagePath);
    const profile = this.#parser.parse(text);
    if (this.#parser.findMissingValues(profile).length === VALUES.length) {
      this.view?.showNoNutritionFoundMessage?.();
      return null;
    }
    this.#servingGrams = this.#parser.extractServingGrams(text);
    this.#details = labelDetails(text);
    emit('ocr:label-read', {
      mode: this.#mode, itemId: this.#itemId ?? await this.#foodLike(this.#details.foodType), name: this.#details.name, unit: this.#details.unit, servingGrams: this.#servingGrams,
      ...Object.fromEntries(VALUES.map((field) => [field, profile[field]])), mock: this.#isMock(),
    });
    return profile;
  }

  /** +editValues(NutritionProfile profile) void · Food macros: these are the food's numbers now, not saved yet. A value that isn't a number from 0 up is refused */
  async editValues(profile) {
    const bad = VALUES.filter((field) => profile[field] != null && !(Number.isFinite(profile[field]) && profile[field] >= 0));
    if (bad.length) throw new Error(`Label values must be numbers from 0 up: ${bad.join(', ')}`);
    this.#set({ ...this.#numbers, label: false, mock: false, values: valuesFrom(profile, this.#numbers.portion, this.#item) });
  }

  /** +confirmForItem(String itemId, NutritionProfile profile) bool · from now on this is what the food holds, everywhere. False if there is no such food */
  async confirmForItem(itemId, profile) {
    const item = (await this.#repository.loadCatalogue()).findItem(itemId);
    if (!item) return false;
    const { portion, mock } = this.#item?.itemId === itemId ? this.#numbers : numbersOf(item, this.#nutrition);
    ownNutrition.set(itemId, { portion, profile: profile.toJSON(), mock });
    emit('macros:numbers-changed', { itemId });
    return true;
  }

  /** +logScannedFood(NutritionProfile profile, float grams, String mealType) MealLogEntry · logs it for today. My Macros logs a scan itself, once you have said how much */
  async logScannedFood(profile, grams, mealType) {
    return new MacroController({ repository: this.#repository }).logManualEntry(profile.forGrams(grams), this.#details.name ?? 'Food', mealType);
  }

  #isMock() {
    return this.#ocr.engineName === 'mock';
  }

  /** The food in the catalogue a packaged food says it is, or null */
  async #foodLike(foodType) {
    return foodType ? (await this.#repository.loadCatalogue()).search(foodType)[0]?.itemId ?? null : null;
  }

  /* ---- Food macros ---- */

  async #openFood(itemId) {
    const catalogue = await this.#repository.loadCatalogue();
    this.#item = catalogue.findItem(itemId);
    if (!this.#item) {
      this.#router.backWhenIdle(); // not awaited: the screen finishes opening first
      return;
    }
    this.#family = catalogue.findFamily(this.#item.familyId);
    this.#stop = on('ocr:label-read', (label) => {
      if (label.mode === 'label' && label.itemId === itemId) this.#set({ ...this.#numbers, label: true, mock: label.mock, values: valuesFrom(label, this.#numbers.portion, this.#item) });
    });
    this.#set(numbersOf(this.#item, this.#nutrition));
  }

  /** These are the numbers now: show them */
  #set(numbers) {
    this.#numbers = numbers;
    if (!this.view) return;
    const profile = profileFrom(numbers, this.#item);
    const scene = numbersScene(numbers, this.#item, this.#family);
    this.view.showValues(profile, { ...scene, actions: this.#actions() });
    this.view.showServingSize(this.#item.toGrams(numbers.portion), scene.portion);
    this.view.highlightMissingValues(this.#parser.findMissingValues(profile));
  }

  #actions() {
    const item = this.#item;
    return {
      portion: (by) => this.#set(withPortion(this.#numbers, by, item)),
      value: (field, by) => this.editValues(profileFrom(withValue(this.#numbers, field, by), item)),
      reset: () => this.#set(numbersOf(item, new NutritionService(new NutritionDatabase(null, { own: false })), { database: true })),
      scan: () => this.#router.go('scan-label', { mode: 'label', itemId: item.itemId }),
      save: async () => {
        if (await this.confirmForItem(item.itemId, profileFrom(this.#numbers, item))) await this.#router.back();
      },
    };
  }
}
