/* Helper, not on class diagram · groups active food batches into tiles, one per family per place, the most urgent batch first (the prototype's tilesOf) */
import { today as todayISO } from '../../../../../core/util/dates.js';

/** Food within this many days of its use-by date (or past it) is going off: the tomato ring and the ! badge (the prototype's OFF) */
export const OFF_DAYS = 2;

/**
 * tilesOf(batches, catalogue, today) → [{ id, familyId, locationId, days, goingOff, batches }]
 *   id         familyId@locationId
 *   batches    that family's batches in that place, soonest to expire first (batches[0] leads the tile)
 *   days       days left on the lead batch
 * Tiles come in the order their family first appears in batches. Used-up batches (amount 0) are skipped.
 */
export function tilesOf(batches, catalogue, today = todayISO()) {
  const tiles = new Map();
  for (const batch of batches) {
    if (batch.isUsedUp()) continue;
    const familyId = catalogue.findItem(batch.itemId)?.familyId;
    if (!familyId) continue;
    const id = familyId + '@' + batch.locationId;
    if (!tiles.has(id)) tiles.set(id, { id, familyId, locationId: batch.locationId, batches: [] });
    tiles.get(id).batches.push(batch);
  }
  const days = (batch) => batch.daysUntilExpiry(today) ?? Infinity;
  return [...tiles.values()].map((tile) => {
    tile.batches.sort((a, b) => days(a) - days(b));
    const lead = days(tile.batches[0]);
    return { ...tile, days: lead, goingOff: lead <= OFF_DAYS };
  });
}
