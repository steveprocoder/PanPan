/* RecipeRankingService «M» · diagram V2 · feature: recipes · status: built */
import { UnitConversionService } from '../../../../shared/catalogue/services/UnitConversionService.js';
import { today } from '../../../../core/util/dates.js';
import { OFF_DAYS, poolFor } from '../../../inventory/index.js';
import { IngredientAvailability } from '../models/IngredientAvailability.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { RecipeMatch } from '../models/RecipeMatch.js';

/** The weights of a recipe's score. The first two and the last are the prototype's */
const PICKED = 10;             // each ingredient whose food is picked to cook
const GOING_OFF = 2;           // each ingredient that would use food going off
const AVAILABLE = 10;          // a recipe with everything in the kitchen; less for a smaller share
const MISSING_COOKWARE = -15;  // each thing it needs that you don't own

/** This share of what is needed counts as enough (a rough weight per onion is never exact) */
const ENOUGH = 0.98;

/**
 * Links on the diagram:
 *   - - > InventoryStore (dependency) checks stock
 *   - - > UnitConversionService (dependency) compares amounts
 *   - - > RecipeMatch (dependency) creates
 *
 * Plain logic: it loads and saves nothing. Every recipe is checked against the whole kitchen, not only the picks, and its score is
 *   scoreExpiryPriority   10 for each ingredient that is picked, and 2 for each that would use food going off
 *   + 10 × scoreAvailability   the share of its ingredients there is enough of, 0 to 1
 *   + cookwareScore       −15 for each thing it needs that you don't own
 * Best first; equal scores keep the order the recipes came in.
 *
 * Two things V4's operations leave out (changes for the team to agree):
 *   the recipes to rank are given to the constructor: new RecipeRankingService({ recipes, units })
 *   scoreAvailability, scoreExpiryPriority, maxServings and findSubstitutes take only a recipe or an ingredient. They use the kitchen,
 *   servings and filter of the last rank() or matchRecipe(), and throw before there was one. After rank(), each recipe is scored at its own baseServings.
 */
export class RecipeRankingService {
  #recipes;
  #units;
  #given = null;

  constructor({ recipes = [], units = new UnitConversionService() } = {}) {
    this.#recipes = recipes;
    this.#units = units;
  }

  /** +rank(InventoryStore inventory, RecipeFilter filter) List<RecipeMatch> · a match for every recipe the filter lets through, best first */
  rank(inventory, filter) {
    this.#given = { inventory, filter, servings: null };
    return this.#recipes
      .filter((recipe) => filter.matches(recipe))
      .map((recipe) => this.#match(recipe))
      .sort((a, b) => b.overallScore - a.overallScore);
  }

  /** +matchRecipe(Recipe recipe, InventoryStore inventory, int servings) RecipeMatch · how one recipe fits the kitchen for that many people */
  matchRecipe(recipe, inventory, servings) {
    this.#given = { inventory, filter: this.#given?.filter ?? new RecipeFilter(), servings };
    return this.#match(recipe);
  }

  /** +scoreAvailability(Recipe recipe) float · the share of its ingredients there is enough of, 0 to 1 */
  scoreAvailability(recipe) {
    const ingredients = recipe.getIngredients();
    if (!ingredients.length) return 0;
    return ingredients.filter((ingredient) => this.#check(ingredient, recipe).status === 'HAVE').length / ingredients.length;
  }

  /** +scoreExpiryPriority(Recipe recipe) float · how much it uses the food you picked, and food that is going off */
  scoreExpiryPriority(recipe) {
    const { filter } = this.#context();
    return recipe.getIngredients().reduce((score, ingredient) => {
      const picked = filter.prioritisedFamilyIds.includes(ingredient.familyId);
      const goingOff = this.#check(ingredient, recipe).pool.some(isGoingOff);
      return score + (picked ? PICKED : 0) + (goingOff ? GOING_OFF : 0);
    }, 0);
  }

  /** +maxServings(Recipe recipe) int · the most people the kitchen can make it for; null when none of its amounts is known */
  maxServings(recipe) {
    const most = recipe.getIngredients()
      .filter((ingredient) => ingredient.gramsKnown && ingredient.baseGrams > 0)
      .map((ingredient) => Math.floor((this.#grams(this.#pool(ingredient)) + 1) / (ingredient.baseGrams / recipe.baseServings)));
    return most.length ? Math.min(...most) : null;
  }

  /** +findSubstitutes(RecipeIngredient ingredient) List<FoodItem> · the family's other items in the kitchen that haven't expired, soonest to expire first */
  findSubstitutes(ingredient) {
    const { inventory } = this.#context();
    const others = poolFor(inventory, { familyId: ingredient.familyId }).map((batch) => batch.itemId).filter((itemId) => itemId !== ingredient.itemId);
    return [...new Set(others)].map((itemId) => inventory.catalogue.findItem(itemId));
  }

  #context() {
    if (!this.#given) throw new Error('RecipeRankingService: call rank() or matchRecipe() first, so there is a kitchen to score against');
    return this.#given;
  }

  #match(recipe) {
    const requestedServings = this.#servingsOf(recipe);
    const availabilityScore = this.scoreAvailability(recipe);
    const expiryPriorityScore = this.scoreExpiryPriority(recipe);
    const cookwareScore = this.#cookwareScore(recipe);
    const match = new RecipeMatch({
      matchId: `match-${recipe.recipeId}-${requestedServings}`, recipeId: recipe.recipeId, requestedServings,
      availabilityScore, expiryPriorityScore, cookwareScore,
      overallScore: expiryPriorityScore + AVAILABLE * availabilityScore + cookwareScore,
      maxServings: this.maxServings(recipe),
    });
    match.recipe = recipe;
    match.availabilities = recipe.getIngredients().map((ingredient) => this.#availability(ingredient, recipe, match.matchId));
    return match;
  }

  #availability(ingredient, recipe, matchId) {
    const { pool, required, available, status } = this.#check(ingredient, recipe);
    const availability = new IngredientAvailability({
      matchId, ingredientId: ingredient.ingredientId, requiredGrams: required, availableGrams: available, status,
      shortfallGrams: required === null ? null : Math.max(0, required - available),
    });
    availability.ingredient = ingredient;
    availability.pool = pool;
    if (pool.length && pool[0].itemId !== ingredient.itemId) [availability.substitute] = this.findSubstitutes(ingredient);
    return availability;
  }

  /** One ingredient against the kitchen: the food it would use, what is needed, what there is, and what that comes to */
  #check(ingredient, recipe) {
    const pool = this.#pool(ingredient);
    const available = this.#grams(pool);
    const required = ingredient.getScaledGrams(recipe.baseServings, this.#servingsOf(recipe));
    // With no amount ("a pinch"), having some of it is enough. Only food that isn't in the catalogue can't be checked
    if (required === null) return { pool, required, available, status: !ingredient.familyId ? 'UNVERIFIED' : pool.length ? 'HAVE' : 'MISSING' };
    const status = available >= required * ENOUGH ? 'HAVE' : available > 0 ? 'PARTIAL' : 'MISSING';
    return { pool, required, available, status };
  }

  #servingsOf(recipe) {
    return this.#context().servings ?? recipe.baseServings;
  }

  #pool(ingredient) {
    return poolFor(this.#context().inventory, ingredient);
  }

  #grams(batches) {
    const { catalogue } = this.#context().inventory;
    return batches.reduce((total, batch) => {
      const item = catalogue.findItem(batch.itemId);
      return total + (this.#units.canConvertToGrams(item.measure, item) ? this.#units.convert(batch.amount, item.measure, 'g', item) : 0);
    }, 0);
  }

  #cookwareScore(recipe) {
    const owned = new Set(this.#context().inventory.cookware.filter((item) => item.owned).map((item) => item.cookwareId));
    const missing = recipe.cookwareIds.filter((id) => !owned.has(id)).length;
    return missing ? missing * MISSING_COOKWARE : 0;
  }
}

/** Within the days that count as going off. Food with no date never is */
function isGoingOff(batch) {
  const days = batch.daysUntilExpiry(today());
  return days !== null && days <= OFF_DAYS;
}
