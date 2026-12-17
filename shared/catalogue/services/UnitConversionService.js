/* UnitConversionService «M» · diagram V2 · feature: shared/catalogue · status: built */

/** Grams in one of each weight or volume unit (ml is stored like grams, as in the prototype). */
const GRAMS = { g: 1, kg: 1000, ml: 1, l: 1000 };

/**
 * Converts amounts between grams, kilograms, millilitres, litres and whole units of a food item.
 * 'unit' needs the item's gramsPerUnit; every other unit needs no item.
 */
export class UnitConversionService {
  /** +convert(float amount, String from, String to, FoodItem item) float · throws if either unit can't be turned into grams */
  convert(amount, from, to, item) {
    if (!this.canConvertToGrams(from, item) || !this.canConvertToGrams(to, item)) {
      throw new Error(`Can't convert ${from} to ${to}${item ? ' for ' + item.itemName : ''}`);
    }
    const grams = from === 'unit' ? this.unitsToGrams(amount, item) : amount * GRAMS[from];
    return to === 'unit' ? this.gramsToUnits(grams, item) : grams / GRAMS[to];
  }

  /** +unitsToGrams(float units, FoodItem item) float */
  unitsToGrams(units, item) {
    return units * (item?.gramsPerUnit || 0);
  }

  /** +gramsToUnits(float grams, FoodItem item) float · 0 when the item has no weight per unit */
  gramsToUnits(grams, item) {
    return item?.gramsPerUnit ? grams / item.gramsPerUnit : 0;
  }

  /** +canConvertToGrams(String unit, FoodItem item) bool */
  canConvertToGrams(unit, item) {
    if (unit === 'unit') return Boolean(item?.gramsPerUnit > 0);
    return Object.hasOwn(GRAMS, unit);
  }
}
