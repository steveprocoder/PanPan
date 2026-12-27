/* Helper, not on class diagram · other people's public recipes, from the backend (GET /api/public-recipes). The demo has no accounts, so it has none */
import { api as appApi } from '../../../../../core/data/api.js';
import { DATA_SOURCE } from '../../../../../core/data/config.js';
import { recipeFromRow } from '../../../core/services/recipe-rows.js';

/** The list is asked for again after this long, so a recipe someone has just shared turns up */
const FRESH_MS = 60_000;

/** new PublicRecipes({ api, now }) is for tests */
export class PublicRecipes {
  #api;
  #now;
  #rows = null;
  #askedAt = 0;

  constructor({ api = DATA_SOURCE === 'database' ? appApi : null, now = Date.now } = {}) {
    this.#api = api;
    this.#now = now;
  }

  async isAvailable() {
    if (!this.#api) return false;
    try {
      await this.#load();
      return true;
    } catch {
      return false;
    }
  }

  /** New models each time. Someone else wrote these, so one with a field of the wrong kind is left out */
  async getAllRecipes() {
    if (!this.#api) return [];
    return (await this.#load()).map(recipeFromRow)
      .filter((recipe) => recipe.baseServings >= 1 && [recipe, ...recipe.ingredients, ...recipe.steps].every((model) => !model.validate().length));
  }

  /** One request, however many ask at once. When asking again fails, the recipes from last time are kept */
  #load() {
    if (this.#rows && this.#now() - this.#askedAt < FRESH_MS) return this.#rows;
    const before = this.#rows;
    this.#askedAt = this.#now();
    this.#rows = this.#api('GET', 'public-recipes').catch((error) => {
      this.#rows = before;
      if (before) return before;
      throw error;
    });
    return this.#rows;
  }
}
