/* TranscriptionService «M» · diagram V2 · feature: recipes/reel-import · status: built */
import { api as appApi } from '../../../../../core/data/api.js';
import { VideoEvidence } from '../models/VideoEvidence.js';

/**
 * Links on the diagram:
 *   - - > VideoEvidence (dependency) produces
 *
 * Gets the words of a link from the backend (backend/recipe_import.py): a website's recipe, a post's caption, and what its video says and
 * shows. Every operation is async, and throws an ApiError whose message can be shown.
 *
 * new TranscriptionService()            the app's
 * new TranscriptionService({ api })     others (tests)
 */
export class TranscriptionService {
  #api;
  /** For each import: is there a video, and the one request for what is in it (its sound and its words are read together) */
  #videos = new WeakMap();

  constructor({ api = appApi } = {}) {
    this.#api = api;
  }

  /** +fetchAccessibleContent(ReelImport reelImport) bool · opens the link and keeps its words in captionText. False when it has neither words nor a video */
  async fetchAccessibleContent(reelImport) {
    const { caption, hasVideo } = await this.#api('POST', 'import/content', { link: reelImport.sourceUrl });
    reelImport.captionText = caption;
    this.#videos.set(reelImport, { hasVideo, evidence: null });
    return Boolean(caption || hasVideo);
  }

  /** +transcribeAudio(ReelImport reelImport) List<VideoEvidence> · what is said */
  async transcribeAudio(reelImport) {
    return (await this.#watch(reelImport)).filter(({ evidenceType }) => evidenceType === 'speech');
  }

  /** +extractCaption(ReelImport reelImport) String · a post's caption, or a website's recipe */
  extractCaption(reelImport) {
    return reelImport.captionText ?? '';
  }

  /** +extractOnScreenText(ReelImport reelImport) List<VideoEvidence> · the words in the picture, and what is shown being done */
  async extractOnScreenText(reelImport) {
    return (await this.#watch(reelImport)).filter(({ evidenceType }) => evidenceType === 'onScreen');
  }

  /** Empty for a website or a post without a video */
  #watch(reelImport) {
    const video = this.#videos.get(reelImport);
    if (!video?.hasVideo) return Promise.resolve([]);
    video.evidence ??= this.#api('POST', 'import/evidence', { link: reelImport.sourceUrl })
      .then((parts) => parts.map((part) => new VideoEvidence({ ...part, importId: reelImport.importId })));
    return video.evidence;
  }
}
