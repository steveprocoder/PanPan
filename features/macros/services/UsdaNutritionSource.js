/* Helper, not on class diagram · the nutrition source used without the backend, and what the backend's database is filled from: USDA's values per 100 g, or PanPan's estimate for a food that has no fair USDA match. Found by the item's profileId */
import sample from '../data/nutrition-sample.js';
import foods from '../data/usda-foods.js';
import usda from '../data/nutrition-usda.js';

const ESTIMATE = 'PanPan estimate';

export class UsdaNutritionSource {
  sourceName = 'USDA FoodData Central';

  /** The item's NutritionProfile record, or null when neither knows it. dataSource says where its values come from: 'USDA SR Legacy 171077' or 'PanPan estimate' */
  lookup(item) {
    const profileId = item?.profileId ?? '';
    const known = Object.hasOwn(usda, profileId);
    if (!known && !Object.hasOwn(sample, profileId)) return null;
    const [kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g] = known ? usda[profileId] : sample[profileId];
    return { profileId, dataSource: known ? `USDA SR Legacy ${foods[profileId]}` : ESTIMATE, preparationState: null, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g };
  }

  isAvailable() {
    return true;
  }
}

/** Every food that has values, for the backend's database: { profileId: record } */
export function allProfiles() {
  const source = new UsdaNutritionSource();
  return Object.fromEntries(Object.keys({ ...sample, ...usda }).map((profileId) => [profileId, source.lookup({ profileId })]));
}
