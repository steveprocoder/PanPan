/* Helper, not on class diagram · the recipe source used today: the prototype's nine recipes, as sample data (not a mock) */
import sample from '../data/recipes-sample.js';

/**
 * index.html?recipes=offline says the source can't be reached, to try what happens then (UC3: the saved recipes are used).
 *
 * new SampleRecipeSource()             reads the page's address
 * new SampleRecipeSource({ search })   another one (tests)
 */
export class SampleRecipeSource {
  sourceName = 'Sample data';

  #offline;

  constructor({ search = globalThis.location?.search ?? '' } = {}) {
    this.#offline = new URLSearchParams(search).get('recipes') === 'offline';
  }

  /** Copies, so nobody can change the sample */
  async getAllRecipes() {
    return structuredClone(sample);
  }

  async getRecipe(recipeId) {
    return structuredClone(sample.find((row) => row.recipeId === recipeId) ?? null);
  }

  async isAvailable() {
    return !this.#offline;
  }
}
