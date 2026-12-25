/* Helper, not on class diagram · turns a picture's path into pixels for the real engines: keeps camera photos as blob: paths, decodes, scales, encodes */
/** How many photos (and decoded pictures) are kept before the oldest is let go */
const KEEP = 4;
const photos = [];
const decoded = new Map();

/** Keep a photo the camera took and give its path (a blob: URL), which is what ScanView hands to onCapture(). */
export function keepPhoto(blob) {
  const path = URL.createObjectURL(blob);
  photos.push(path);
  while (photos.length > KEEP) {
    const old = photos.shift();
    URL.revokeObjectURL(old);
    decoded.delete(old);
  }
  return path;
}

/** The picture at path (a blob: URL or a fixture's URL), upright as the phone took it. Rejects for an empty or mock path. */
export function loadImage(path) {
  if (!path || String(path).startsWith('mock:')) return Promise.reject(new Error(`Not a real picture: '${path}'`));
  if (!decoded.has(path)) {
    const image = (async () => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`Could not load the picture '${path}' (${response.status})`);
      return createImageBitmap(await response.blob(), { imageOrientation: 'from-image' });
    })();
    image.catch(() => decoded.delete(path));
    decoded.set(path, image);
    while (decoded.size > KEEP) decoded.delete(decoded.keys().next().value);
  }
  return decoded.get(path);
}

/** Draw image no larger than maxSide on its longest side; small images are enlarged up to minSide (at most twice). */
export function drawScaled(image, maxSide, minSide = 0) {
  const longest = Math.max(image.width, image.height);
  let scale = Math.min(1, maxSide / longest);
  if (minSide && longest < minSide) scale = Math.min(2, minSide / longest);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  return { canvas, ctx, width, height };
}

/** Luma (0 to 255) of every pixel, row by row */
export function grayPixels(ctx, width, height) {
  const { data } = ctx.getImageData(0, 0, width, height);
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i++) gray[i] = (data[4 * i] * 77 + data[4 * i + 1] * 150 + data[4 * i + 2] * 29) >> 8;
  return gray;
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  if (canvas.convertToBlob) return canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the picture'))), type, quality));
}

/** A JPEG of the picture no larger than maxSide, to send to the server */
export async function toJpeg(image, maxSide) {
  return canvasToBlob(drawScaled(image, maxSide).canvas, 'image/jpeg', 0.85);
}

function makeCanvas(width, height) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
