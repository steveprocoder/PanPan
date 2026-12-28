/* Helper, not on class diagram · works out what the recipe screens draw, as plain text, numbers and icon names (c, r, sv and rp in the prototype's renderVals). RecipeController hands them to its view */
import { EMOJI } from '../../../../design-system/icons/icons.js';
import { OFF_DAYS, foodCardData, placeText, poolFor } from '../../../inventory/index.js';
import { isFinished } from './own-recipes.js';
import { findLink, placeOf } from './recipe-link.js';
import { heroIcons, iconOf, ingredientAmount, ingredientName, timeText } from './recipe-text.js';

/** Food with up to this many days left is "soon": amber */
const SOON_DAYS = 5;
/** More days than this reads '30+' */
const MANY_DAYS = 30;

/** What Do I Cook?: a tile for each food family you can still use, soonest first (so food going off leads). Never meal prep, nor expired food */
export function pickTiles(store, places, today) {
  const familyIds = new Set(store.getActiveBatches().map((batch) => store.catalogue.findItem(batch.itemId)?.familyId));
  return [...familyIds]
    .map((familyId) => ({ familyId, batches: poolFor(store, { familyId }, today) }))
    .filter(({ batches }) => batches.length)
    .map(({ familyId, batches }) => {
      const family = store.catalogue.findFamily(familyId);
      const days = batches[0].daysUntilExpiry(today) ?? Infinity;
      return {
        id: familyId, familyId, icon: family.iconName, days, goingOff: days <= OFF_DAYS,
        label: family.familyName + (Number.isFinite(days) ? `, ${days} ${days === 1 ? 'day' : 'days'} left` : ''),
        daysText: days > MANY_DAYS ? `${MANY_DAYS}+` : String(days),
        urgency: days <= OFF_DAYS ? 'is-urgent' : days <= SOON_DAYS ? 'is-soon' : '',
        card: foodCardData({ family, batches, catalogue: store.catalogue }),
        where: placeText(batches[0].locationId, places),
      };
    })
    .sort((a, b) => a.days - b.days);
}

/** There is enough of it, or there is some and the recipe doesn't say how much */
const isHere = ({ status, pool }) => status === 'HAVE' || (status === 'UNVERIFIED' && pool.length > 0);

/** A recipe's card on Recipe ideas and Saved: its pictures, how many ingredients are short, and the cookware you don't own */
export function recipeCard(match) {
  const { recipe } = match;
  const name = recipe.title || 'No name yet';
  const unfinished = !isFinished(recipe);
  const short = match.availabilities.filter((availability) => !isHere(availability)).length;
  const missing = recipe.getCookware().filter((item) => !item.owned).map(({ cookwareName }) => ({ icon: kitIcon(cookwareName), name: cookwareName.toLowerCase() }));
  const names = missing.map(({ name }) => name).join(', ');
  return {
    recipeId: recipe.recipeId, name, icons: recipe.getIngredients().map(iconOf), short, ready: !short, missing, unfinished,
    notes: cardNotes(recipe, unfinished),
    label: name + (unfinished ? ', not finished' : short ? `, ${short} missing` : ', you have everything') + (missing.length ? `, needs ${names}` : ''),
    missingLabel: missing.length ? `You don’t have: ${names}` : '',
  };
}

/** The small print on a card: { icon, text } each. Who made it, or for your own, where it is from and who can see it */
function cardNotes(recipe, unfinished) {
  const { from, seenBy, by } = originOf(recipe);
  return [by && { text: by }, recipe.isMine && from && { icon: from.icon, text: from.name }, unfinished ? { text: 'Not finished' } : seenBy && { text: seenBy }].filter(Boolean);
}

/** Where a recipe comes from: { by: 'By Sam', seenBy: 'Public' or 'Private' for your own, from: placeOf() its link, link }, each null when it has none */
function originOf(recipe) {
  const link = findLink(recipe.sourceUrl); // someone else may have written it, so it is checked again
  return {
    by: !recipe.isMine && recipe.creatorName ? `By ${recipe.creatorName}` : null,
    seenBy: recipe.isMine ? (recipe.isPublic ? 'Public' : 'Private') : null,
    from: link && placeOf(link), link,
  };
}

/** What the Recipe page draws for a match. list is the shopping list: only an active one counts as "on the list" */
export function recipePage(match, { store, list, places, today }) {
  const { recipe } = match;
  const active = list?.status === 'active' && list.entries.length ? list : null;
  const listed = ({ familyId, displayText }) => Boolean(active?.entries.some((entry) =>
    (familyId ? entry.item?.familyId === familyId : !entry.item && entry.displayName.toLowerCase() === displayText.trim().toLowerCase())));
  const missing = match.availabilities.filter((availability) => !isHere(availability));
  return {
    time: timeText(recipe),
    hero: heroIcons(recipe),
    origin: originOf(recipe),
    ready: match.availabilities.length - missing.length,
    total: match.availabilities.length,
    allListed: missing.length > 0 && missing.every(({ ingredient }) => listed(ingredient)),
    leftToBuy: active ? active.entries.length - active.getBoughtEntries().length : null,
    rows: Object.fromEntries(match.availabilities.map((availability) =>
      [availability.ingredientId, ingredientRow(availability, { catalogue: store.catalogue, places, today, onList: listed(availability.ingredient) })])),
    cookware: Object.fromEntries(recipe.getCookware().map(({ cookwareId, cookwareName }) =>
      [cookwareId, { icon: kitIcon(cookwareName), label: cookwareName.charAt(0).toUpperCase() + cookwareName.slice(1) }])),
  };
}

/** One ingredient: how much, where it is in the kitchen, and the food card of what it would use */
function ingredientRow({ ingredient, pool, substitute, status, requiredGrams, availableGrams }, { catalogue, places, today, onList }) {
  const { family } = ingredient;
  const missing = Boolean(family) && !pool.length; // what isn't in the catalogue can't be in the kitchen either: you check it yourself
  const using = substitute ? `using ${substitute.itemName} · ` : '';
  const only = status === 'PARTIAL' ? `only ${Math.round(availableGrams)} g · ` : '';
  return {
    label: ingredientName(ingredient),
    amount: ingredientAmount(ingredient, requiredGrams),
    where: !family ? (onList ? 'on your shopping list' : 'PanPan can’t check this one') : missing ? 'none in the kitchen' : using + only + placeText(pool[0].locationId, places),
    tone: missing ? 'is-missing' : status === 'PARTIAL' ? 'is-short' : '',
    soon: pool.some((batch) => (batch.daysUntilExpiry(today) ?? Infinity) <= OFF_DAYS),
    missing, onList,
    tile: {
      id: ingredient.ingredientId, familyId: ingredient.familyId, icon: iconOf(ingredient), label: family?.familyName ?? ingredient.displayText,
      card: pool.length ? foodCardData({ family, batches: pool, catalogue }) : null, where: !pool.length ? '' : placeText(pool[0].locationId, places),
    },
  };
}

/** Cookware's name is its icon; your own, and any without a drawing, gets the cooking icon */
const kitIcon = (cookwareName) => (Object.hasOwn(EMOJI, cookwareName) ? cookwareName : 'cooking');
