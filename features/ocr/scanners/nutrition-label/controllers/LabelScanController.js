/* LabelScanController «C» · diagram V3 · feature: ocr/nutrition-label · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';
import { emit } from '../../../../../core/event-bus.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { NutritionLabelParser } from '../services/NutritionLabelParser.js';

/** The numbers of a NutritionProfile that mean something, in the order of the event */
const VALUES = ['kcalPer100g', 'proteinPer100g', 'carbohydratePer100g', 'fatPer100g'];

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   - - > OCRService (dependency) reads image
 *   - - > NutritionLabelParser (dependency) parses text
 *   - - > FoodCatalogue (dependency) attaches profile to food
 *   - - > MacroController (dependency) logs scanned food
 *
 * The route's params say what is scanned: { mode: 'label', itemId } for the label of a food in the kitchen (Food macros),
 * { mode: 'food' } for a packaged food (My Macros). Built (Phase 3, Part B): captureLabel and editValues. confirmForItem and
 * logScannedFood belong to Food macros and My Macros (Phase 6), which also build LabelReviewView.
 * Every label read, or corrected, is announced as 'ocr:label-read' { mode, itemId, servingGrams, kcalPer100g, proteinPer100g,
 * carbohydratePer100g, fatPer100g } (numbers and ids only; a value the label didn't give is null). Phase 6 listens.
 *
 * new LabelScanController()                      the app's OCR engine
 * new LabelScanController({ ocr, parser })       others (tests)
 */
export class LabelScanController extends Controller {
  #ocr;
  #parser;
  #mode = 'label';
  #itemId = null;
  #servingGrams = null;

  constructor({ ocr = new OCRService(), parser = new NutritionLabelParser() } = {}) {
    super();
    this.#ocr = ocr;
    this.#parser = parser;
  }

  /** The screen opens: say what is scanned (the title and hint follow) and start the camera. scene is not on V4, as for the receipt scan */
  async enter({ mode = 'label', itemId = null } = {}) {
    this.#mode = mode === 'food' ? 'food' : 'label';
    this.#itemId = this.#mode === 'label' ? itemId : null;
    await this.view?.showCameraPreview?.({ mock: this.#ocr.engineName === 'mock', mode: this.#mode, itemId: this.#itemId });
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
    this.#announce(profile);
    return profile;
  }

  /**
   * +editValues(NutritionProfile profile) void
   * The values were corrected by hand (Phase 6's review screen): a value that is missing or not a number from 0 up is refused,
   * and the corrected label is announced again.
   */
  async editValues(profile) {
    const bad = VALUES.filter((field) => profile[field] != null && !(Number.isFinite(profile[field]) && profile[field] >= 0));
    if (bad.length) throw new Error(`Label values must be numbers from 0 up: ${bad.join(', ')}`);
    this.#announce(profile);
  }

  /** +confirmForItem(String itemId, NutritionProfile profile) bool · Phase 6 (Food macros) */
  confirmForItem(itemId, profile) {
    throw new Error('Not built yet: LabelScanController.confirmForItem');
  }

  /** +logScannedFood(NutritionProfile profile, float grams, String mealType) MealLogEntry · Phase 6 (My Macros) */
  logScannedFood(profile, grams, mealType) {
    throw new Error('Not built yet: LabelScanController.logScannedFood');
  }

  #announce(profile) {
    emit('ocr:label-read', {
      mode: this.#mode, itemId: this.#itemId, servingGrams: this.#servingGrams,
      kcalPer100g: profile.kcalPer100g, proteinPer100g: profile.proteinPer100g,
      carbohydratePer100g: profile.carbohydratePer100g, fatPer100g: profile.fatPer100g,
    });
  }
}
