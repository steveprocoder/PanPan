/* Helper, not on class diagram · seed rows for receipts: the prototype's three old receipts (r1, r2, r3), 17, 10 and 3 days ago, all confirmed */
import { inDays } from '../../../../../core/data/seed-helpers.js';

// The prototype also keeps the time of day (11:05, 18:42 ...); purchaseDate is a date, so it is not kept here.
export default [
  { receiptId: 'rcpt-1', retailerName: null, purchaseDate: inDays(-17), totalPrice: 31.1, imagePath: null, status: 'confirmed' },
  { receiptId: 'rcpt-2', retailerName: null, purchaseDate: inDays(-10), totalPrice: 14.85, imagePath: null, status: 'confirmed' },
  { receiptId: 'rcpt-3', retailerName: null, purchaseDate: inDays(-3), totalPrice: 23.4, imagePath: null, status: 'confirmed' },
];
