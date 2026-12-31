/* Helper, not on class diagram · how the kitchen, fridge and cupboard are laid out: which places each screen shows, how many foods fit, the scene's position from the phone's size, and how a place reads on the food card */

/** The cupboard's six shelves, top first (the prototype's CUP_SHELVES) */
export const CUPBOARD_SHELVES = ['loc-shelf1', 'loc-shelf2', 'loc-shelf3', 'loc-shelf4', 'loc-shelf5', 'loc-shelf6'];
export const FRUIT_BOWL = 'loc-counter';
export const OPEN_SHELVES = ['loc-open1', 'loc-open2'];
export const FRIDGE_SHELVES = ['loc-f1', 'loc-f2', 'loc-f3', 'loc-f4'];
export const FRIDGE_DOOR = 'loc-door';
export const VEG_DRAWER = 'loc-drawer';
export const FREEZER = 'loc-freezer';

/** How many foods fit in each place outside the fridge (the prototype's CAPS); moving food keeps to it */
export const CAPS = { 'loc-shelf1': 6, 'loc-shelf2': 6, 'loc-shelf3': 6, 'loc-shelf4': 6, 'loc-shelf5': 6, 'loc-shelf6': 6, 'loc-counter': 3, 'loc-open1': 2, 'loc-open2': 2 };

/** The kitchen's wall unit shows this many foods from the cupboard's top two shelves (the prototype's PREVIEW) */
export const PREVIEW = { 'loc-shelf1': 6, 'loc-shelf2': 6 };

/** The furniture is this wide, with its margins */
const LEAST_WIDTH = 350;

/** A place on the food card: 'Fridge, shelf 2', 'Fruit bowl', 'Open shelf', 'Cupboard, Dry food' (the prototype's spotLabel) */
export function placeText(locationId, places) {
  const name = places[locationId] ?? '';
  if (OPEN_SHELVES.includes(locationId)) return 'Open shelf';
  if (CUPBOARD_SHELVES.includes(locationId)) return name ? 'Cupboard, ' + name : 'Cupboard';
  return name || 'Kitchen';
}

/**
 * The kitchen scene's position, in px, from the phone's size (the prototype's kg, kz and cz).
 * The scene is drawn for 375 x 667; a taller phone spreads it out and a wider one centres it.
 *   top, bottom   the wall unit's top, and the counter and fridge's bottom
 *   floor         the floor's height
 *   shelf         the open shelves' top: centred between the wall unit and the food in the fruit bowl
 *   scale         a phone too small for the scene shows all of it smaller; width and height are then the scene's own size
 *   fridgeOrigin, cupboardOrigin   where the Fridge and Cupboard screens zoom out from
 */
export function sceneGeometry(phoneWidth, phoneHeight) {
  const scale = Math.min(1, phoneWidth / LEAST_WIDTH, phoneHeight / 667);
  const [width, height] = [phoneWidth / scale, phoneHeight / scale];
  const onPhone = (n) => Math.round(n * scale);
  const extra = Math.max(0, height - 667);
  const left = Math.round((width - 375) / 2);
  const top = 78 + Math.round(extra * 0.1);
  const bottom = Math.round(extra * 0.55);
  const unitBottom = top + 215;
  const bowlTop = height - bottom - 292;
  return {
    scale,
    width,
    height,
    top,
    bottom,
    floor: 82 + bottom,
    shelf: unitBottom + Math.max(2, Math.round((bowlTop - unitBottom - 72) / 2)),
    fridgeOrigin: `${onPhone(left + 299)}px ${onPhone(height - bottom - 372 + 156)}px`,
    cupboardOrigin: `${onPhone(left + 203)}px ${onPhone(top + 105)}px`,
  };
}

/** The phone's size, or the design size if there is no phone in the page yet */
export function phoneSize() {
  const phone = document.querySelector('.pp-phone');
  return { width: phone?.clientWidth || 390, height: phone?.clientHeight || 844 };
}
