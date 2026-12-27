/* Helper, not on class diagram · the recipe source for the backend's SQLite database: the recipes everyone shares, fetched once each time the app opens */
import { api as appApi } from '../../../../../core/data/api.js';

/** new DatabaseRecipeSource({ api }) is for tests */
export class DatabaseRecipeSource {
  sourceName = 'PanPan recipes';

  #api;
  #rows = null;

  constructor({ api = appApi } = {}) {
    this.#api = api;
  }

  /** Copies, so nobody can change the ones kept here */
  async getAllRecipes() {
    return structuredClone(await this.#load());
  }

  async getRecipe(recipeId) {
    return structuredClone((await this.#load()).find((row) => row.recipeId === recipeId) ?? null);
  }

  async isAvailable() {
    try {
      await this.#load();
      return true;
    } catch {
      return false;
    }
  }

  /** One request, however many ask at once. One that failed is tried again the next time */
  #load() {
    this.#rows ??= this.#api('GET', 'recipes').catch((error) => {
      this.#rows = null;
      throw error;
    });
    return this.#rows;
  }
}
