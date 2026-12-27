/* VideoEvidence «M» · diagram V2 · feature: recipes/reel-import · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { VideoEvidenceSchema } from '../schema/video-evidence.schema.js';

/**
 * One thing a post's video says (evidenceType 'speech') or shows ('onScreen'), and when. confidence isn't known: Gemini doesn't give one.
 * Fields: VideoEvidenceSchema in ../schema/video-evidence.schema.js (a new field is one line there).
 */
export class VideoEvidence extends Model {
  static schema = VideoEvidenceSchema;
  static collection = 'videoEvidence';

  /** +hasTimestamp() bool · we know where in the video it is */
  hasTimestamp() {
    return this.startSeconds !== null;
  }
}
