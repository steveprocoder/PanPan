/* Helper, not on class diagram · the foods picked to cook: one set for the session, shared by the kitchen, fridge and cupboard (KitchenView.pickedFamilyIds); never saved */
import { emit } from '../../../../../../core/event-bus.js';

const picked = new Set();

/**
 * Picks are family ids. Every change emits 'inventory:picks-changed' { familyIds }, so each open screen redraws its ticks and
 * pick bar. They are screen state, not data, so the view changes them itself. What Do I Cook? (Phase 5) reads them
 * through features/inventory/index.js.
 */
export const cookPicks = {
  list: () => [...picked],
  has: (familyId) => picked.has(familyId),
  toggle(familyId) {
    if (!picked.delete(familyId)) picked.add(familyId);
    changed();
  },
  remove(familyId) {
    if (picked.delete(familyId)) changed();
  },
  clear() {
    if (!picked.size) return;
    picked.clear();
    changed();
  },
};

function changed() {
  emit('inventory:picks-changed', { familyIds: cookPicks.list() });
}
