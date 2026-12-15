/* Helper, not on class diagram · seed rows for receiptLines: the lines of the prototype's three old receipts, as printed (r1 to r3) */

// quantity and unit are in the food's own measure. The prototype has no prices per line, so linePrice is null; the BAG FOR LIFE is not food.
export default [
  { lineId: 'line-1-01', receiptId: 'rcpt-1', printedName: 'STEAK', quantity: 2, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-beef-steak' },
  { lineId: 'line-1-02', receiptId: 'rcpt-1', printedName: 'FISH FILLETS', quantity: 2, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-fish' },
  { lineId: 'line-1-03', receiptId: 'rcpt-1', printedName: 'BACON', quantity: 300, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-bacon' },
  { lineId: 'line-1-04', receiptId: 'rcpt-1', printedName: 'POTATOES', quantity: 6, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-potato-baking' },
  { lineId: 'line-1-05', receiptId: 'rcpt-1', printedName: 'LETTUCE', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-lettuce' },
  { lineId: 'line-1-06', receiptId: 'rcpt-1', printedName: 'CUCUMBER', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-cucumber' },
  { lineId: 'line-1-07', receiptId: 'rcpt-1', printedName: 'YOGHURT', quantity: 500, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-yoghurt' },
  { lineId: 'line-1-08', receiptId: 'rcpt-1', printedName: 'JUICE', quantity: 1000, unit: 'ml', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-juice' },
  { lineId: 'line-1-09', receiptId: 'rcpt-1', printedName: 'BUTTER', quantity: 250, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-butter' },
  { lineId: 'line-1-10', receiptId: 'rcpt-1', printedName: 'BAG FOR LIFE', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: false, confirmed: false, itemId: null },
  { lineId: 'line-2-01', receiptId: 'rcpt-2', printedName: 'PENNE', quantity: 500, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-pasta-penne' },
  { lineId: 'line-2-02', receiptId: 'rcpt-2', printedName: 'BASMATI', quantity: 1000, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-rice-basmati' },
  { lineId: 'line-2-03', receiptId: 'rcpt-2', printedName: 'ONIONS', quantity: 3, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-onion-brown' },
  { lineId: 'line-2-04', receiptId: 'rcpt-2', printedName: 'GARLIC', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-garlic' },
  { lineId: 'line-2-05', receiptId: 'rcpt-2', printedName: 'APPLES', quantity: 4, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-apple' },
  { lineId: 'line-2-06', receiptId: 'rcpt-2', printedName: 'BANANAS', quantity: 6, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-banana' },
  { lineId: 'line-3-01', receiptId: 'rcpt-3', printedName: 'MILK', quantity: 1000, unit: 'ml', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-milk' },
  { lineId: 'line-3-02', receiptId: 'rcpt-3', printedName: 'EGGS', quantity: 6, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-eggs' },
  { lineId: 'line-3-03', receiptId: 'rcpt-3', printedName: 'BREAD', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-bread' },
  { lineId: 'line-3-04', receiptId: 'rcpt-3', printedName: 'CHKN BREAST', quantity: 2, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-chicken-breast' },
  { lineId: 'line-3-05', receiptId: 'rcpt-3', printedName: 'BROCCOLI', quantity: 1, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-broccoli' },
  { lineId: 'line-3-06', receiptId: 'rcpt-3', printedName: 'TOMATOES', quantity: 6, unit: 'unit', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-tomato-salad' },
  { lineId: 'line-3-07', receiptId: 'rcpt-3', printedName: 'CHEDDAR', quantity: 400, unit: 'g', linePrice: null, confidence: 1, foodLine: true, confirmed: true, itemId: 'item-cheese-cheddar' },
];
