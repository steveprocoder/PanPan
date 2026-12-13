/* ReelImport «M» · diagram V2 · feature: recipes/reel-import · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { ReelImportSchema } from '../schema/reel-import.schema.js';

/**
 * Note on diagram: Accepts Instagram Reel and TikTok links via Share or paste. If the video cannot be read, offer manual recipe entry.
 * Fields: ReelImportSchema in ../schema/reel-import.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── VideoEvidence [1 to 0..*] (composition) collects
 *   ───> Recipe [0..* to 0..1] (association) produces draft
 */
export class ReelImport extends Model {
  static schema = ReelImportSchema;
  static collection = 'reelImports';

  /** +detectPlatform() String */
  detectPlatform() {
    throw new Error('Not built yet: ReelImport.detectPlatform');
  }

  /** +validateUrl() bool */
  validateUrl() {
    throw new Error('Not built yet: ReelImport.validateUrl');
  }

  /** +getEvidence() List<VideoEvidence> */
  getEvidence() {
    throw new Error('Not built yet: ReelImport.getEvidence');
  }

  /** +markForReview() void */
  markForReview() {
    throw new Error('Not built yet: ReelImport.markForReview');
  }

  /** +markConfirmed() void */
  markConfirmed() {
    throw new Error('Not built yet: ReelImport.markConfirmed');
  }

  /** +markFailed(String reason) void */
  markFailed(reason) {
    throw new Error('Not built yet: ReelImport.markFailed');
  }
}
