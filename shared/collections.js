/* Helper, not on class diagram · the collections shared/ owns, with their model and seed file; core/feature-registry.js adds them to every feature's */
import { UserProfile } from './user/models/UserProfile.js';
import { FoodFamily } from './catalogue/models/FoodFamily.js';
import { FoodItem } from './catalogue/models/FoodItem.js';

/**
 * The same shape as a feature's collections in its index.js (ARCHITECTURE.md section 4):
 *   collectionName: { model: TheModel, seed: () => import('./area/data/collectionName.seed.js') }
 * The model's schema says which field is the id; the seed file exports default [ ...rows ].
 */
export const collections = {
  userProfiles: { model: UserProfile, seed: () => import('./user/data/userProfiles.seed.js') },
  foodFamilies: { model: FoodFamily, seed: () => import('./catalogue/data/foodFamilies.seed.js') },
  foodItems: { model: FoodItem, seed: () => import('./catalogue/data/foodItems.seed.js') },
  // The person's own: the foods their meal prep tubs are (core/data/meal-prep-food.js). They start empty, so they have no seed
  mealPrepFamilies: { model: FoodFamily },
  mealPrepItems: { model: FoodItem },
};
