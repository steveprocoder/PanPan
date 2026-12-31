/* Helper, not on class diagram · which nutrition source NutritionDatabase asks: the backend's database when it serves the app, the USDA values in the frontend everywhere else */
import { DATA_SOURCE } from '../../../core/data/config.js';

/** 'database' = DatabaseNutritionSource. 'usda' = UsdaNutritionSource (data/nutrition-usda.js), which the database is filled from. 'sample' = SampleNutritionSource (data/nutrition-sample.js), PanPan's estimates alone. Another one (UK CoFID, Open Food Facts) is a new file beside them. */
export const NUTRITION_SOURCE = DATA_SOURCE === 'database' ? 'database' : 'usda';
