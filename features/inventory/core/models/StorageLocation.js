/* StorageLocation «M» · diagram V2 · feature: inventory · status: built */
import { Model } from '../../../../core/base/Model.js';
import { StorageLocationSchema } from '../schema/storage-location.schema.js';

/** The longest a place's name may be (the prototype's shelf label field has maxLength 16). */
const MAX_NAME = 16;
/** What a place is called when its name is cleared. */
const FALLBACK = { cupboard: 'Cupboard', fridge: 'Fridge', freezer: 'Freezer' };

/**
 * Fields: StorageLocationSchema in ../schema/storage-location.schema.js (a new field is one line there).
 *
 * One place food is kept: a cupboard shelf, the fruit bowl, an open shelf, a fridge shelf, the door, the veg drawer
 * or the freezer. locationType is 'cupboard', 'fridge' or 'freezer'.
 */
export class StorageLocation extends Model {
  static schema = StorageLocationSchema;
  static collection = 'storageLocations';

  /** +rename(String newName) void · trimmed and cut to 16 characters; an empty name is allowed (the shelf shows no tab) */
  rename(newName) {
    this.locationName = String(newName ?? '').trim().slice(0, MAX_NAME);
  }

  /** +getDisplayName() String · the name, or 'Cupboard', 'Fridge' or 'Freezer' when it has none */
  getDisplayName() {
    return this.locationName || FALLBACK[this.locationType] || 'Kitchen';
  }
}
