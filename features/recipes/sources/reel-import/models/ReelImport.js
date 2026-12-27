/* ReelImport «M» · diagram V2 · feature: recipes/reel-import · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { findLink, placeOf } from '../../../core/services/recipe-link.js';
import { ReelImportSchema } from '../schema/reel-import.schema.js';

/**
 * Note on diagram: Accepts Instagram Reel and TikTok links via Share or paste. If the video cannot be read, offer manual recipe entry.
 * Fields: ReelImportSchema in ../schema/reel-import.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── VideoEvidence [1 to 0..*] (composition) collects
 *   ───> Recipe [0..* to 0..1] (association) produces draft
 *
 * Any app's link is accepted, and any recipe website's. importMethod is 'share' or 'paste'; status is 'new', 'review', 'confirmed' or 'failed'.
 * Not stored: the recipe keeps the link. captionText is a post's caption or a website's recipe. evidence is what its video says and shows,
 * held in memory (ReelImportController fills it in).
 */
export class ReelImport extends Model {
  static schema = ReelImportSchema;
  static collection = 'reelImports';

  evidence = [];

  /** +detectPlatform() String · 'tiktok', 'instagram' ... or 'website'; null when there is no link. Kept in platform */
  detectPlatform() {
    this.platform = this.validateUrl() ? placeOf(this.sourceUrl).id : null;
    return this.platform;
  }

  /** +validateUrl() bool */
  validateUrl() {
    return Boolean(this.sourceUrl) && findLink(this.sourceUrl) === this.sourceUrl;
  }

  /** +getEvidence() List<VideoEvidence> · in the order of the video */
  getEvidence() {
    return [...this.evidence].sort((a, b) => a.startSeconds - b.startSeconds);
  }

  /** +markForReview() void · there is a draft for the person to check, or to fill in */
  markForReview() {
    this.status = 'review';
  }

  /** +markConfirmed() void · its recipe is saved */
  markConfirmed() {
    this.status = 'confirmed';
  }

  /** +markFailed(String reason) void */
  markFailed(reason) {
    this.status = 'failed';
    this.failureReason = reason;
  }
}
