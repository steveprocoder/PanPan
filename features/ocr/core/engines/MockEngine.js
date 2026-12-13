/* Helper, not on class diagram · MOCK OCR engine: OCRService reads text through it until a real engine is added beside it; it will play back each scanner's mockSamples like the prototype (Phase 3) */

export class MockEngine {
  name = 'mock';

  readText(imagePath) {
    throw new Error('Not built yet: MockEngine.readText');
  }

  imageQuality(imagePath) {
    throw new Error('Not built yet: MockEngine.imageQuality');
  }
}
