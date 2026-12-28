/* Helper, not on class diagram · opening and closing the food card on any screen that shows food: a tap on the food opens it; another tap, the card's ✕, a tap elsewhere or Escape closes it */
import { cookPicks } from './cook-picks.js';
import { FoodCard, placeCard } from './FoodCard.js';

/**
 * foodCards(frame) → { tap(tile, open), show(tile, element, options), hide() }
 *   frame                         the screen's element, which the card goes in
 *   tap(tile, open)               the food was tapped: closes its card if it is open, otherwise calls open(), which calls show()
 *   show(tile, element, options)  options are FoodCard's where, showMacros and actions; a button closes the card, then does its work
 */
export function foodCards(frame) {
  let open = null;
  /** The food whose card this very press closed (behaviours.js), so the tap that follows doesn't open it again */
  let justClosed = null;
  let closedByPress = null;
  frame.addEventListener('pointerdown', () => {
    closedByPress = justClosed;
    justClosed = null;
  });

  function hide() {
    if (!open) return;
    const { card, element } = open;
    const hadFocus = card.contains(document.activeElement);
    card.remove();
    open = null;
    if (hadFocus) element.focus({ preventScroll: true });
  }

  function show(tile, element, { actions = [], ...options }) {
    hide();
    const card = FoodCard({
      ...options, data: tile.card,
      actions: actions.map((action) => ({ ...action, onClick: () => { hide(); action.onClick(); } })),
      onClose: () => {
        justClosed = tile.id;
        setTimeout(() => { justClosed = null; });
        hide();
      },
    });
    open = { id: tile.id, card, element };
    frame.append(card);
    placeCard(card, element, frame);
    card.focus({ preventScroll: true });
  }

  return {
    hide, show,
    tap(tile, openCard) {
      const again = tile.id === open?.id || tile.id === closedByPress;
      closedByPress = null;
      if (again) hide();
      else openCard();
    },
  };
}

/** The card's button that picks a food to cook, or unpicks it */
export function cookAction({ familyId, label }) {
  const picked = cookPicks.has(familyId);
  return { icon: 'cooking', text: picked ? "Don't cook with this" : 'Cook with this', label: `${picked ? "Don't cook" : 'Cook'} with ${label}`, onClick: () => cookPicks.toggle(familyId) };
}
