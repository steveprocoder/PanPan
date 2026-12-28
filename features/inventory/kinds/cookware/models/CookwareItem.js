/* CookwareItem «M» · diagram V3 · feature: inventory/cookware · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { CookwareItemSchema } from '../schema/cookware-item.schema.js';

/**
 * Diagram: (changed in V3)
 * Fields: CookwareItemSchema in ../schema/cookware-item.schema.js (a new field is one line there).
 *
 * A piece of cookware: one of the Cookware icons (cookwareName is the icon name), or one the user typed (custom) while the screen still had a field for it.
 */
export class CookwareItem extends Model {
  static schema = CookwareItemSchema;
  static collection = 'cookwareItems';

  /** +setOwned(bool owned) void */
  setOwned(owned) {
    this.owned = Boolean(owned);
  }
}
