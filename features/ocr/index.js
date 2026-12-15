/* Helper, not on class diagram · public API of the OCR feature: the only file other features may import */
import { scanners } from './core/scanners.js';

export { scanners };

/** Screens: { name, view, controller, params }, from every scanner. Filled in below as each screen is built (Phase 3). */
export const routes = [];

/** Collections with their model and seed file: each scanner's own (receipts and receiptLines come from the receipt scanner). */
export const collections = Object.assign({}, ...scanners.map((scanner) => scanner.collections ?? {}));
