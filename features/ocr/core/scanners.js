/* Helper, not on class diagram · the OCR scanners registry: each scanner is checked against scanner-contract.js at start-up */
import { check } from './scanner-contract.js';
import receipt from '../scanners/receipt/scanner.js';
import nutritionLabel from '../scanners/nutrition-label/scanner.js';

// A new scanner: one import line above, and its name in this list.
export const scanners = [receipt, nutritionLabel].map(check);
