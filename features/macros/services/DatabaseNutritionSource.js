/* Helper, not on class diagram · the nutrition source for the backend's SQLite database: the values UsdaNutritionSource gives, stored there. loadNutrition() fetches them once as the app opens, because lookup() answers at once */
import { api as appApi } from '../../../core/data/api.js';

let profiles = new Map();

/** Without them the app still opens: a food's macros then say they are missing, never zero */
export async function loadNutrition({ api = appApi } = {}) {
  try {
    profiles = new Map((await api('GET', 'nutrition')).map((profile) => [profile.profileId, profile]));
  } catch {
    profiles = new Map();
  }
}

export class DatabaseNutritionSource {
  sourceName = 'PanPan nutrition';

  /** The item's NutritionProfile record, or null when there is none for it */
  lookup(item) {
    return structuredClone(profiles.get(item?.profileId) ?? null);
  }

  isAvailable() {
    return profiles.size > 0;
  }
}
