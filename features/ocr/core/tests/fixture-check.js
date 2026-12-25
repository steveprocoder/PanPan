/* Helper, not on class diagram · fixture check, run in the browser with a real engine: do the real photos in core/data reach the parser cleanly, and does the blurry one ask for a retake?
 *
 * Open the app with ?ocr=vision (or ?ocr=tesseract), then in the dev console:
 *   const { checkFixtures } = await import('/features/ocr/core/tests/fixture-check.js');
 *   await checkFixtures();
 * Each food line is checked twice, so a miss says whose it is:
 *   inText    the OCR text has a line with the name and the price as printed (the engine's job)
 *   parsed    the receipt scanner's parse() gave a line with that name and price (the parser's job)
 */
import { OCRService } from '../services/OCRService.js';
import { scanners } from '../scanners.js';

const DATA = new URL('../data/', import.meta.url);
const key = (text) => String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const pence = (price) => Math.round(Number(price) * 100);

export async function checkFixtures({ ocr = new OCRService(), parse = scanners.find((s) => s.id === 'receipt').parse } = {}) {
  if (ocr.engineName === 'mock') throw new Error('The fixtures need a real engine: open the app with ?ocr=vision or ?ocr=tesseract');
  const fixtures = await (await fetch(new URL('fixtures.json', DATA))).json();
  const receipts = [];
  for (const fixture of fixtures.receipts) {
    const path = new URL(fixture.file, DATA).href;
    const quality = await ocr.imageQuality(path);
    const text = await ocr.readText(path);
    const textLines = text.split('\n');
    const parsedLines = parse(text).lines;
    const rows = fixture.foodLines.map((food) => ({
      food,
      inText: textLines.some((line) => key(line).includes(key(food.name)) && line.includes(Number(food.price).toFixed(2))),
      parsed: parsedLines.some((line) => key(line.printedName) === key(food.name) && pence(line.linePrice) === pence(food.price)),
    }));
    const list = (filter) => rows.filter(filter).map((r) => `${r.food.name} ${Number(r.food.price).toFixed(2)}`).join('; ');
    receipts.push({
      file: fixture.file, engine: ocr.engineName, quality, readable: ocr.isReadable(quality), foodLines: rows.length,
      inText: rows.filter((r) => r.inText).length, parsed: rows.filter((r) => r.parsed).length,
      missedByOcr: list((r) => !r.inText), missedByParser: list((r) => r.inText && !r.parsed), text,
    });
  }
  const blurry = [];
  for (const file of fixtures.blurry) {
    const quality = await ocr.imageQuality(new URL(file, DATA).href);
    blurry.push({ file, quality, retake: !ocr.isReadable(quality) });
  }
  const labels = [];
  for (const fixture of fixtures.labels) {
    const path = new URL(fixture.file, DATA).href;
    const quality = await ocr.imageQuality(path);
    labels.push({ file: fixture.file, quality, readable: ocr.isReadable(quality), text: await ocr.readText(path) });
  }
  const pass = receipts.length === 5 && receipts.every((r) => r.readable && r.foodLines > 0 && r.parsed === r.foodLines)
    && blurry.length > 0 && blurry.every((b) => b.retake);
  console.table(receipts.map(({ text, ...row }) => row));
  console.table(blurry);
  console.table(labels.map(({ text, ...row }) => row));
  console.log(pass ? 'PASS: every food line reached the parser and every blurry photo asks for a retake' : 'NOT YET: see the tables');
  return { pass, receipts, blurry, labels };
}
