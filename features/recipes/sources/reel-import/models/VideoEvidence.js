/* VideoEvidence «M» · diagram V2 · feature: recipes/reel-import · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { VideoEvidenceSchema } from '../schema/video-evidence.schema.js';

/**
 * Fields: VideoEvidenceSchema in ../schema/video-evidence.schema.js (a new field is one line there).
 */
export class VideoEvidence extends Model {
  static schema = VideoEvidenceSchema;
  static collection = 'videoEvidence';

  /** +hasTimestamp() bool */
  hasTimestamp() {
    throw new Error('Not built yet: VideoEvidence.hasTimestamp');
  }
}
