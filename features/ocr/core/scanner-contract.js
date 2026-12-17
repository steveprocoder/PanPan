/* Helper, not on class diagram · the scanner contract: what every OCR scanner (receipt, nutrition label) provides; check(scanner) throws if a field is missing */
import { EMOJI } from '../../../design-system/icons/icons.js';

/**
 * @typedef {Object} Scanner
 * @property {string}   id           short name, e.g. 'receipt'
 * @property {string}   icon         a PanPan.Emoji name (must be in design-system/icons/icons.js)
 * @property {string}   route        the name of its scan screen, e.g. 'scan-receipt'
 * @property {Function} scanView     its scan view class (extends core/views/ScanView.js)
 * @property {Function} reviewView   its review view class
 * @property {Function} controller   its controller class
 * @property {(rawText: string) => any} parse   OCR text to a structured result
 * @property {Object[]} [routes]       optional: the screens the scanner adds ({ name, view, controller, params }); features/ocr/index.js lists them
 * @property {Object} [collections]    optional: the collections the scanner owns ({ name: { model, seed } }); features/ocr/index.js adds them
 * @property {() => Promise<MockSamples>} mockSamples  the mock scans MockEngine plays back
 *
 * @typedef {Object} MockSamples  what mockSamples() gives MockEngine
 * @property {string[]} kinds  the picture kinds it prints, as in 'mock:<kind>/<rest>' ('receipt'; 'label' and 'food')
 * @property {(rest: string, kind: string) => (string|Promise<string>)} text  the printed text for the part of the path after 'mock:<kind>/', and the kind (a scanner with two kinds needs it)
 */

const FIELDS = {
  id: 'string',
  icon: 'string',
  route: 'string',
  scanView: 'function',
  reviewView: 'function',
  controller: 'function',
  parse: 'function',
  mockSamples: 'function',
};

/** Throws if the scanner is missing a field or has the wrong type; returns the scanner. */
export function check(scanner) {
  for (const [field, type] of Object.entries(FIELDS)) {
    const value = scanner?.[field];
    if (typeof value !== type || value === null) {
      throw new Error(`OCR scanner '${scanner?.id ?? '?'}' needs ${field} (${type})`);
    }
  }
  if (!Object.hasOwn(EMOJI, scanner.icon)) throw new Error(`OCR scanner '${scanner.id}' icon '${scanner.icon}' is not an icon in icons.js`);
  return scanner;
}
