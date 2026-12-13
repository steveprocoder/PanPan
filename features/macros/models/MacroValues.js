/* MacroValues «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { MacroValuesSchema } from '../schema/macro-values.schema.js';

/**
 * Fields: MacroValuesSchema in ../schema/macro-values.schema.js (a new field is one line there).
 */
export class MacroValues extends Model {
  static schema = MacroValuesSchema;
  static collection = 'macroValues';

  /** +add(MacroValues other) MacroValues */
  add(other) {
    throw new Error('Not built yet: MacroValues.add');
  }

  /** +scale(float factor) MacroValues */
  scale(factor) {
    throw new Error('Not built yet: MacroValues.scale');
  }
}
