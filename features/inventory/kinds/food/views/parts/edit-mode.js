/* Helper, not on class diagram · Edit mode in the fridge and cupboard (the prototype's custom and movePick): is it on, and which food is being moved. Screen state, never saved */

let on = false;
let moving = null;

/**
 * One state for the session, because Add or edit food starts a move and the Cupboard finishes it.
 * moving is a tile id, 'familyId@locationId', or null. Leaving the fridge, the cupboard or the form with Back ends it.
 */
export const editMode = {
  get on() { return on; },
  get moving() { return moving; },
  toggle() {
    on = !on;
    moving = null;
  },
  startMoving(tileId) {
    on = true;
    moving = tileId;
  },
  stopMoving() { moving = null; },
  stop() {
    on = false;
    moving = null;
  },
};
