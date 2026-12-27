/* Helper, not on class diagram · which nutrition source NutritionDatabase asks: the backend's database when it serves the app, the sample data everywhere else */
import { DATA_SOURCE } from '../../../core/data/config.js';

/** 'database' = DatabaseNutritionSource. 'sample' = SampleNutritionSource (data/nutrition-sample.js). A real one (UK CoFID, Open Food Facts) is a new file beside them. */
export const NUTRITION_SOURCE = DATA_SOURCE === 'database' ? 'database' : 'sample';
