/* ExpiryEstimationService «M» · diagram V2 · feature: inventory/food · status: built */
import { addDays, today as todayISO } from '../../../../../core/util/dates.js';

/** Opened food keeps this many days at most, by food type (the prototype's OPEN_DAYS); any other type keeps 5 */
const OPEN_DAYS = { Dairy: 5, Meat: 2, Fish: 1, Seafood: 1, 'Tinned food': 3, Sauce: 30, Spread: 30, Drink: 5, Bakery: 4, Salad: 2, 'Leafy greens': 2, 'Meal prep': 1, 'Plant protein': 3 };
const OPEN_DAYS_OTHER = 5;
/** Frozen food keeps at least this many days (the prototype's TYPE_DAYS.Frozen; it has no other freezing rule) */
const FROZEN_DAYS = 90;

/**
 * Best-before dates: from an item's shelf life, shortened once opened, lengthened in the freezer.
 * Dates are 'YYYY-MM-DD' strings.
 */
export class ExpiryEstimationService {
  /** +estimateBestBefore(FoodItem item, StorageLocation place, Date bought) Date · bought + the item's shelf life; frozen food keeps longer */
  estimateBestBefore(item, place, bought = todayISO()) {
    const date = addDays(bought, item?.shelfLifeDays ?? 7);
    return place?.locationType === 'freezer' ? this.adjustForFreezing(date) : date;
  }

  /**
   * +adjustForOpened(Date date, String foodType) Date
   * foodType: not on diagram V3 (V4 candidate). The prototype's rule needs it: opened food keeps OPEN_DAYS for its type
   * (5 days for any other type), so the date becomes the earlier of the old date and today plus that.
   */
  adjustForOpened(date, foodType) {
    const keep = addDays(todayISO(), OPEN_DAYS[foodType] ?? OPEN_DAYS_OTHER);
    return !date || keep < date ? keep : date;
  }

  /** +adjustForFreezing(Date date) Date · the later of the date and today plus 90 days (assumption: the prototype has no freezing rule) */
  adjustForFreezing(date) {
    const keep = addDays(todayISO(), FROZEN_DAYS);
    return !date || keep > date ? keep : date;
  }
}
