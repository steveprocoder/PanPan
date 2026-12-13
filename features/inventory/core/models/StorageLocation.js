/* StorageLocation «M» · diagram V2 · feature: inventory · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { StorageLocationSchema } from '../schema/storage-location.schema.js';

/**
 * Fields: StorageLocationSchema in ../schema/storage-location.schema.js (a new field is one line there).
 */
export class StorageLocation extends Model {
  static schema = StorageLocationSchema;
  static collection = 'storageLocations';

  /** +rename(String newName) void */
  rename(newName) {
    throw new Error('Not built yet: StorageLocation.rename');
  }

  /** +getDisplayName() String */
  getDisplayName() {
    throw new Error('Not built yet: StorageLocation.getDisplayName');
  }
}
