/* Helper, not on class diagram · MOCK: what the mock receipt prints when there is a shopping list: the list's food, as { name, qty } lines (the prototype's shoot()) */
import { repository as appRepository } from '../../../../../core/data/LocalRepository.js';
import { FoodMatchingService } from '../../../../../shared/catalogue/services/FoodMatchingService.js';
import { UNSURE_BELOW } from '../models/ReceiptLine.js';
import { garble } from './mock-receipts.js';

/**
 * listLines({ repository }) → [{ name: 'MILK', qty: '1L' }], one per food on the current shopping list: the active list, or
 * Shopping Day's picks. [] when there is none. Typed entries with no food in the catalogue are left out.
 * It reads the list through LocalRepository, so the scanner never imports the shopping feature (the diagram has no line between them).
 */
export async function listLines({ repository = appRepository, learned } = {}) {
  const list = await repository.loadShoppingList();
  const entries = list?.entries.filter((entry) => entry.item) ?? [];
  if (!entries.length) return [];
  const catalogue = await repository.loadCatalogue();
  const matcher = new FoodMatchingService(catalogue, learned ? { learned } : undefined);
  return entries.map(({ item, packCount }) => ({ name: printedName(item, catalogue, matcher), qty: printedAmount(item.measure, packCount * item.usualPackSize) }));
}

/**
 * The name a till would print: one that reads back as this food. The item's first alias, its name, or its family's name with it;
 * best is one that still reads back as this food, but unsure, when the mock garbles it.
 */
function printedName(item, catalogue, matcher) {
  const family = catalogue.findFamily(item.familyId);
  const names = [item.aliases?.[0], item.itemName, `${family.familyName} ${item.itemName}`, family.familyName].filter(Boolean).map((name) => name.toUpperCase());
  const readsBack = (printedName) => {
    const line = { printedName, confidence: 0 };
    return matcher.matchLine(line)?.itemId === item.itemId ? line.confidence : 0;
  };
  const sure = names.filter((name) => readsBack(name) >= UNSURE_BELOW);
  const unsureWhenGarbled = (name) => {
    const confidence = readsBack(garble(name));
    return confidence > 0 && confidence < UNSURE_BELOW;
  };
  return sure.find(unsureWhenGarbled) ?? sure[0] ?? names.at(-1);
}

/** An amount as a till prints it: ×6, 400G, 1.5KG, 250ML, 1L */
function printedAmount(measure, amount) {
  if (measure === 'unit') return '×' + amount;
  const [small, large] = measure === 'ml' ? ['ML', 'L'] : ['G', 'KG'];
  return amount >= 1000 ? +(amount / 1000).toFixed(3) + large : amount + small;
}
