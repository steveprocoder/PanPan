/* Helper, not on class diagram · what a use-soon alert says: the soonest food and how many more (the prototype's pushPreview) */
import { foodName } from '../../inventory/index.js';

/** alertWords(batches, catalogue, today) → { icon, title, text }; batches are soonest first */
export function alertWords(batches, catalogue, today) {
  const [batch] = batches;
  const item = catalogue.findItem(batch.itemId);
  const family = catalogue.findFamily(item.familyId);
  const more = batches.length - 1;
  return { icon: family.iconName, title: 'PanPan', text: `${foodName(item, family)} ${goesOff(batch.daysUntilExpiry(today))}${more ? `, and ${more} more` : ''}` };
}

function goesOff(days) {
  if (days < 0) return 'has gone off';
  if (days === 0) return 'goes off today';
  if (days === 1) return 'goes off tomorrow';
  return `goes off in ${days} days`;
}
