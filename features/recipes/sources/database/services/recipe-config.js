/* Helper, not on class diagram · which recipe source RecipeDatabase asks: the backend's database when it serves the app, the sample data everywhere else */
import { DATA_SOURCE } from '../../../../../core/data/config.js';

/** 'database' = DatabaseRecipeSource. 'sample' = SampleRecipeSource (data/recipes-sample.js). Another real source is a new file beside them. */
export const RECIPE_SOURCE = DATA_SOURCE === 'database' ? 'database' : 'sample';
