/* Helper, not on class diagram · the cooking modes registry: each mode is checked against mode-contract.js at start-up */
import { check } from './mode-contract.js';
import phone from '../modes/phone/mode.js';
import ar from '../modes/ar/mode.js';
import headset from '../modes/headset/mode.js';

// A new mode: one import line above, and its name in this list.
export const modes = [phone, ar, headset].map(check);
