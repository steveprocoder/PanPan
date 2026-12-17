/* Helper, not on class diagram · which OCR engine OCRService reads through: 'mock' today, a real engine later (one change here) */
import { MockEngine } from './MockEngine.js';

/** The engine for each name OCR_ENGINE may give. A real engine is one new file beside MockEngine.js and one line here. */
export const ENGINES = { mock: MockEngine };

/** 'mock' = MockEngine (plays back each scanner's mockSamples). */
export const OCR_ENGINE = 'mock';
