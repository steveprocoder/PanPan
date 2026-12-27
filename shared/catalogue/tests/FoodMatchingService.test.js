/* Helper, not on class diagram · tests for FoodMatchingService: names made plain, exact and garbled lines matched with a confidence, learned corrections, and the four suggestions */
import { FoodMatchingService } from '../services/FoodMatchingService.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

async function matcher() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const catalogue = await new LocalRepository({ source, collections }).loadCatalogue();
  return new FoodMatchingService(catalogue, { learned: new Map() });
}
const line = (printedName) => ({ printedName, confidence: 1 });

export async function namesBecomePlainWords() {
  const m = await matcher();
  equal(m.normaliseName('CHKN BREAST'), 'chicken breast', 'abbreviations are written out');
  equal(m.normaliseName('MILK  1L  £2.35'), 'milk', 'amount and price go');
  equal(m.normaliseName('CHEDDAR 400G'), 'cheddar');
  equal(m.normaliseName('EGGS ×6'), 'eggs');
  equal(m.normaliseName('LOOSE ONIONS 3 PK'), 'onions', 'pack words go');
  equal(m.normaliseName('FISH FILLETS'), 'fish');
  equal(m.normaliseName(null), '');
}

export async function anExactNameIsSureAndSetsTheConfidence() {
  const m = await matcher();
  const milk = line('MILK');
  equal(m.matchLine(milk).itemId, 'item-milk');
  equal(milk.confidence, 1);
  const chicken = line('CHKN BREAST');
  equal(m.matchLine(chicken).itemId, 'item-chicken-breast');
  assert(chicken.confidence >= 0.75, 'a clean line is sure');
}

export async function aGarbledNameStillGetsAGuessButIsUnsure() {
  const m = await matcher();
  for (const [text, itemId] of [['MLK', 'item-milk'], ['BRD', 'item-bread'], ['GGS', 'item-eggs'], ['CHCKN BRST', 'item-chicken-breast'], ['JC', 'item-juice']]) {
    const l = line(text);
    equal(m.matchLine(l)?.itemId, itemId, text);
    assert(l.confidence < 0.75, `${text} is unsure (${l.confidence})`);
    assert(l.confidence > 0, `${text} is guessed`);
  }
}

export async function aLineThatIsNoFoodMatchesNothing() {
  const m = await matcher();
  const bag = line('CARRIER BAG');
  equal(m.matchLine(bag), null);
  equal(bag.confidence, 0);
  equal(m.matchLine(line('')), null);
  equal(m.matchLine(line('WINE GUMS ZZZ')), null);
}

export async function aFoodWithSeveralItemsIsLessSureUnlessTheLineNamesOne() {
  const m = await matcher();
  const named = line('CHKN THIGHS');
  const vague = line('CHICKEN');
  equal(m.matchLine(named).itemId, 'item-chicken-thighs');
  equal(m.matchLine(vague).itemId, 'item-chicken-breast', 'the family\'s first item');
  assert(vague.confidence < named.confidence && vague.confidence >= 0.75, 'a little less sure, still not amber');
  const mince = line('MINCE');
  m.matchLine(mince);
  assert(mince.confidence < 0.75, 'two foods are called mince: unsure');
}

export async function likeNamesAreToldApart() {
  const m = await matcher();
  for (const [name, itemId] of [
    ['CHICKEN STOCK', 'item-stock-chicken'], ['TMTS', 'item-tomato-salad'], ['TOMATO PUREE', 'item-tomato-puree'], ['CREME FRAICHE', 'item-creme-fraiche'], ['CRÈME FRAÎCHE', 'item-creme-fraiche'],
    ['BLACK PEPPER', 'item-black-pepper'], ['RED PEPPER', 'item-pepper-red'], ['PEANUT BUTTER', 'item-peanut-butter'], ['DOUBLE CREAM', 'item-cream'],
  ]) equal(m.matchLine(line(name))?.itemId, itemId, name);
}

export async function aLearnedCorrectionWinsFromThenOn() {
  const m = await matcher();
  const first = line('MLK');
  equal(m.matchLine(first).itemId, 'item-milk');
  m.learnCorrection('MLK', 'item-butter');
  const again = line('mlk 1l');
  equal(m.matchLine(again).itemId, 'item-butter', 'the learned food, whatever the amount or case');
  equal(again.confidence, 1, 'and it is sure');
  const other = await matcher();
  equal(other.matchLine(line('MLK')).itemId, 'item-milk', 'corrections kept in a matcher of their own stay there');
}

export async function aLearnedCorrectionLastsForTheSessionAcrossMatchers() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const catalogue = await new LocalRepository({ source, collections }).loadCatalogue();
  new FoodMatchingService(catalogue).learnCorrection('XYZ SPECIAL', 'item-eggs');
  equal(new FoodMatchingService(catalogue).matchLine(line('XYZ SPECIAL')).itemId, 'item-eggs');
}

export async function ingredientCandidatesAreTheBestFourOfTheFoodFormSearch() {
  const m = await matcher();
  const found = m.findIngredientCandidates('chick');
  assert(found.length >= 1 && found.length <= 4, 'at most four');
  equal(found[0].itemId, 'item-chicken-breast');
  deepEqual(m.findIngredientCandidates(''), []);
}
