/* CookwareItem «M» · diagram V3 · feature: inventory/cookware · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { CookwareItemSchema } from '../schema/cookware-item.schema.js';

/**
 * Diagram: (changed in V3)
 * Fields: CookwareItemSchema in ../schema/cookware-item.schema.js (a new field is one line there).
 */
export class CookwareItem extends Model {
  static schema = CookwareItemSchema;
  static collection = 'cookwareItems';

  /** +setOwned(bool owned) void */
  setOwned(owned) {
    throw new Error('Not built yet: CookwareItem.setOwned');
  }
}
