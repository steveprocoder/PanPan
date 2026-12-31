/* Helper, not on class diagram · what Add or edit food is holding before it is saved: searching, picking, the steppers and the Opened switch (the prototype's fe, pickFood and toggleOpened) */
import { addDays, today as todayISO } from '../../../../../core/util/dates.js';
import { nextAmount } from './amount-steps.js';
import { MEAL_PREP, amtText, foodName, shortDay } from './food-text.js';

const MOST_SUGGESTIONS = 4;
/** The use-by date can't go further back than this many days ago */
const EARLIEST_DAYS = -7;
const DAY_MS = 864e5;

/** Where a food of this type goes in the fridge or the cupboard, when its usual place is in the other one (the prototype's autoSpot) */
export function autoPlace(foodType, side) {
  const is = (...types) => types.includes(foodType);
  if (side === 'fridge') {
    if (is('Frozen')) return 'loc-freezer';
    if (is('Veg', 'Salad', 'Leafy greens', 'Herbs', 'Spice')) return 'loc-drawer';
    if (is('Drink')) return 'loc-door';
    if (is('Meat', 'Fish', 'Seafood')) return 'loc-f2';
    return is('Dairy', 'Eggs', 'Plant protein') ? 'loc-f1' : 'loc-f3';
  }
  if (is('Fruit')) return 'loc-counter';
  if (is('Veg')) return 'loc-shelf3';
  if (is('Bakery')) return 'loc-shelf2';
  if (is('Tinned food', 'Sauce', 'Spread')) return 'loc-shelf4';
  if (is('Baking')) return 'loc-shelf5';
  return is('Snack', 'Breakfast', 'Drink') ? 'loc-shelf6' : 'loc-shelf1';
}

/**
 * foodForm({ batch, side, catalogue, locations, expiry, closedDate, showMacros }) → the form
 *   batch        the FoodBatch to edit; leave it out to add food
 *   side         'fridge' or 'cupboard': where the food is being added
 *   catalogue, locations, expiry   the FoodCatalogue, the StorageLocations and the ExpiryEstimationService
 *   closedDate   the date an opened batch had before it was opened, if that is known
 * InventoryController makes it and gives it to FoodFormView, which draws state() and calls the rest. Nothing is saved here:
 * saving goes through InventoryController.addItem or editBatch, with values().
 */
export function foodForm({ batch = null, side = 'cupboard', catalogue, locations, expiry, closedDate = null, showMacros = true, packs = [], openPack = () => {} }) {
  const placeOf = (locationId) => locations.find((location) => location.locationId === locationId);
  const sideOf = (locationId) => (placeOf(locationId)?.locationType === 'cupboard' ? 'cupboard' : 'fridge');
  let item = batch ? catalogue.findItem(batch.itemId) : null;
  let held = batch
    ? { amount: batch.amount, bestBefore: batch.bestBeforeDate, locationId: batch.locationId, opened: batch.opened }
    : { amount: 0, bestBefore: null, locationId: null, opened: false };
  let closed = closedDate ?? held.bestBefore;
  const opened = JSON.stringify(held);

  const family = () => (item ? catalogue.findFamily(item.familyId) : null);
  const daysTo = (date) => (date ? Math.round((Date.parse(date) - Date.parse(todayISO())) / DAY_MS) : 0);
  const daysLeft = () => daysTo(held.bestBefore);
  /** 'Wed 3 Dec · 500 g', with the item when the packs aren't all the same one */
  const packLabel = ({ itemId, bestBeforeDate, amount }) => {
    const of = catalogue.findItem(itemId);
    const name = packs.some((pack) => pack.itemId !== itemId) ? `${of.itemName}, ` : '';
    return `${name}${bestBeforeDate ? shortDay(daysTo(bestBeforeDate)) : 'No date'} · ${amtText(of.measure, amount, family()?.foodType === MEAL_PREP)}`;
  };
  const moveDate = (days) => { held.bestBefore = addDays(todayISO(), Math.max(EARLIEST_DAYS, daysLeft() + days)); };

  return {
    /** What the form shows: plain text and numbers */
    state() {
      const { foodType, iconName } = family() ?? {};
      return {
        title: batch ? 'Edit food' : 'Add food',
        saveText: !batch ? 'Add' : held.amount > 0 ? 'Save' : 'Used up',
        canSave: Boolean(item) && (Boolean(batch) || held.amount > 0),
        chosen: Boolean(item),
        icon: iconName ?? 'list',
        name: item ? foodName(item, family()) : '',
        locationId: held.locationId,
        places: Object.fromEntries(locations.map((location) => [location.locationId, location.locationName])),
        amount: item ? amtText(item.measure, held.amount, foodType === MEAL_PREP) : '',
        canLess: Boolean(item) && held.amount > 0,
        when: held.bestBefore ? shortDay(daysLeft()) : 'No date',
        canSooner: daysLeft() > EARLIEST_DAYS,
        opened: held.opened,
        canMove: Boolean(batch && item) && sideOf(held.locationId) === 'cupboard',
        canMacros: showMacros && Boolean(item),
        packs: packs.length < 2 ? [] : packs.map((pack) => ({ batchId: pack.batchId, label: packLabel(pack), isThis: pack.batchId === batch.batchId })),
        changed: JSON.stringify(held) !== opened,
        tileId: item ? `${item.familyId}@${held.locationId}` : null,
      };
    },
    /** The best matches for what was typed: [{ itemId, icon, label }] */
    search(text) {
      return catalogue.search(text).slice(0, MOST_SUGGESTIONS).map((found) => {
        const of = catalogue.findFamily(found.familyId);
        // The catalogue gives a family's first item for a family hit, so an item is named in full ("Chicken (breast)")
        return { itemId: found.itemId, icon: of.iconName, label: foodName(found, of) };
      });
    },
    /** A shop pack of it, fresh, in its usual place (or the right place for its type, if that is in the other screen) */
    pick(itemId) {
      item = catalogue.findItem(itemId);
      const usual = item.defaultLocationId;
      const locationId = sideOf(usual) === side ? usual : autoPlace(family().foodType, side);
      const bestBefore = expiry.estimateBestBefore(item, placeOf(locationId), todayISO());
      held = { amount: item.usualPackSize, bestBefore, locationId, opened: false };
      closed = bestBefore;
    },
    less() { held.amount = nextAmount(held.amount, -1, item.measure); },
    more() { held.amount = nextAmount(held.amount, 1, item.measure); },
    sooner() { moveDate(-1); },
    later() { moveDate(1); },
    /** Opening brings the date forward to what that type keeps once opened; closing again puts the date back */
    toggleOpened() {
      if (held.opened) held.bestBefore = closed;
      else {
        closed = held.bestBefore;
        held.bestBefore = expiry.adjustForOpened(held.bestBefore, family().foodType);
      }
      held.opened = !held.opened;
    },
    /** Another pack of this food takes this one's place in the form */
    openPack,
    values: () => ({ itemId: item?.itemId ?? null, ...held }),
  };
}
