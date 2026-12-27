/* RecipeDatabase «M» · diagram V2 · feature: recipes/database · status: built */
import { Recipe } from '../../../core/models/Recipe.js';
import { RecipeIngredient } from '../../../core/models/RecipeIngredient.js';
import { RecipeStep } from '../../../core/models/RecipeStep.js';
import { DatabaseRecipeSource } from './DatabaseRecipeSource.js';
import { SampleRecipeSource } from './SampleRecipeSource.js';
import { RECIPE_SOURCE } from './recipe-config.js';
import { check } from './recipe-source-contract.js';

/** The source for each name recipe-config.js may give. */
const SOURCES = { sample: SampleRecipeSource, database: DatabaseRecipeSource };

/**
 * Gets recipes from the source recipe-config.js names (the backend's database, or sample data), and hands out Recipe models with their ingredients and steps
 * attached. They come from the source, not from LocalRepository, which keeps only saved ones. Every method is async, as a real source is.
 * new RecipeDatabase()          the source in recipe-config.js
 * new RecipeDatabase(source)    another one (tests)
 */
export class RecipeDatabase {
  /** -String sourceName */
  sourceName = null;

  #source;

  constructor(source = null) {
    if (!source && !SOURCES[RECIPE_SOURCE]) throw new Error(`No recipe source called '${RECIPE_SOURCE}' (recipe-config.js)`);
    this.#source = check(source ?? new SOURCES[RECIPE_SOURCE]());
    this.sourceName = this.#source.sourceName;
  }

  /** +getRecipe(String recipeId) Recipe · null when there is no such recipe, or the source can't be reached */
  async getRecipe(recipeId) {
    if (!await this.isAvailable()) return null;
    const row = await this.#source.getRecipe(recipeId);
    return row ? toRecipe(row) : null;
  }

  /** +getAllRecipes() List<Recipe> · in the source's order; [] when it can't be reached */
  async getAllRecipes() {
    if (!await this.isAvailable()) return [];
    return (await this.#source.getAllRecipes()).map(toRecipe);
  }

  /** +isAvailable() bool */
  async isAvailable() {
    return this.#source.isAvailable();
  }
}

function toRecipe({ ingredients, steps, ...fields }) {
  const recipe = new Recipe(fields);
  recipe.ingredients = ingredients.map((row) => new RecipeIngredient(row));
  recipe.steps = steps.map((row) => new RecipeStep(row));
  return recipe;
}
