/* MacroValues «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { MacroValuesSchema } from '../schema/macro-values.schema.js';

/**
 * Fields: MacroValuesSchema in ../schema/macro-values.schema.js (a new field is one line there).
 * Values are not rounded; screens round them. add() and scale() return new MacroValues and change neither side.
 */
export class MacroValues extends Model {
  static schema = MacroValuesSchema;
  static collection = 'macroValues';

  /** +add(MacroValues other) MacroValues */
  add(other) {
    return this.#map((value, name) => value + (other?.[name] ?? 0));
  }

  /** +scale(float factor) MacroValues */
  scale(factor) {
    return this.#map((value) => value * factor);
  }

  /** New MacroValues with every number field changed; every schema field counts, so a new macro needs no change here */
  #map(change) {
    const out = {};
    for (const [name, field] of Object.entries(this.constructor.schema)) {
      out[name] = field.type === 'number' ? change(this[name] ?? 0, name) : this[name];
    }
    return new this.constructor(out);
  }
}
