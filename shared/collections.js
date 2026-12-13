/* Helper, not on class diagram · the collections shared/ owns, with their model and seed file; core/feature-registry.js adds them to every feature's */
import { UserProfile } from './user/models/UserProfile.js';

/**
 * The same shape as a feature's collections in its index.js (ARCHITECTURE.md section 4):
 *   collectionName: { model: TheModel, seed: () => import('./area/data/collectionName.seed.js') }
 * The model's schema says which field is the id; the seed file exports default [ ...rows ].
 */
export const collections = {
  userProfiles: { model: UserProfile, seed: () => import('./user/data/userProfiles.seed.js') },
};
