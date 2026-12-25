/* Helper, not on class diagram · how readable a real photo is, from 0 to 1: sharpness of its sharpest areas, less if it is too dark or too bright */
import { drawScaled, grayPixels, loadImage } from './image-source.js';

/**
 * PROVISIONAL, to calibrate with the fixtures (tests/fixture-check.js): the sharpness that scores exactly 0.5, the
 * MIN_READABLE_QUALITY in OCRService. Sharpness is the variance of the Laplacian (how strongly brightness changes at
 * edges); printed text in focus gives large values, motion blur or a missed focus gives small ones.
 */
export const SHARPNESS_AT_HALF = 120;
/** The photo is measured at this size (px, longest side), so the score does not depend on the phone's resolution */
export const MEASURE_SIDE = 800;
/** Square tiles the photo is split into (px); the sharpest quarter is scored, so plain background around a receipt does not count against it */
const TILE = 64;

/** Quality of the picture at path; 0 if it cannot be loaded. */
export async function measureQuality(path) {
  try {
    const { ctx, width, height } = drawScaled(await loadImage(path), MEASURE_SIDE);
    return qualityFromGray(grayPixels(ctx, width, height), width, height);
  } catch {
    return 0;
  }
}

/** Quality from luma pixels: sharpness mapped to 0..1, times an exposure factor. Rounded to 2 places. */
export function qualityFromGray(gray, width, height) {
  const q = sharpnessToQuality(sharpness(gray, width, height)) * exposureFactor(mean(gray));
  return Math.round(Math.min(1, Math.max(0, q)) * 100) / 100;
}

/** v / (v + SHARPNESS_AT_HALF): 0 for a flat picture, 0.5 at SHARPNESS_AT_HALF, towards 1 for a crisp one */
export function sharpnessToQuality(variance, half = SHARPNESS_AT_HALF) {
  return variance > 0 ? variance / (variance + half) : 0;
}

/** Mean Laplacian variance of the sharpest quarter of the tiles */
export function sharpness(gray, width, height) {
  const scores = [];
  for (let y = 0; y < height; y += TILE) {
    for (let x = 0; x < width; x += TILE) {
      scores.push(laplacianVariance(gray, width, x, y, Math.min(TILE, width - x), Math.min(TILE, height - y)));
    }
  }
  scores.sort((a, b) => b - a);
  const top = scores.slice(0, Math.max(1, Math.ceil(scores.length / 4)));
  return top.reduce((sum, v) => sum + v, 0) / top.length;
}

/** Variance of the 4-neighbour Laplacian over a tile (its edge pixels are skipped) */
export function laplacianVariance(gray, width, x0 = 0, y0 = 0, w = width, h = gray.length / width) {
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = y0 + 1; y < y0 + h - 1; y++) {
    for (let x = x0 + 1; x < x0 + w - 1; x++) {
      const i = y * width + x;
      const v = gray[i - width] + gray[i + width] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  if (!n) return 0;
  const m = sum / n;
  return sumSq / n - m * m;
}

/** 1 for normal light; falls to 0 for a very dark (sensor noise looks sharp) or washed-out photo. PROVISIONAL limits. */
export function exposureFactor(meanGray) {
  return Math.min(1, Math.max(0, (meanGray - 20) / 40), Math.max(0, (250 - meanGray) / 20));
}

function mean(gray) {
  let sum = 0;
  for (let i = 0; i < gray.length; i++) sum += gray[i];
  return gray.length ? sum / gray.length : 0;
}
