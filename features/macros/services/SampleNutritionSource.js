/* Helper, not on class diagram · the nutrition source with PanPan's estimates alone: values per 100 g for every seeded food (not a mock), found by the item's profileId */
import sample from '../data/nutrition-sample.js';

export class SampleNutritionSource {
  sourceName = 'Sample data';

  /** The item's NutritionProfile record, or null when there are no sample values for it */
  lookup(item) {
    const values = Object.hasOwn(sample, item?.profileId ?? '') ? sample[item.profileId] : null;
    if (!values) return null;
    const [kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g] = values;
    return { profileId: item.profileId, dataSource: this.sourceName, preparationState: null, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g };
  }

  isAvailable() {
    return true;
  }
}
