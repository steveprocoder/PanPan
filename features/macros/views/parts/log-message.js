/* Helper, not on class diagram · says what was just logged, with Undo, over whichever screen is open: Meal done says it, and My Macros may open while it shows (the prototype's one message) */
import { messageSpot } from '../../../../shared/notifications/views/message.js';

const spot = messageSpot();
/** The last message shown, so drawing the day again doesn't bring one back that has gone */
let said = null;

/** showLogMessage(el, message) · el is any element on the phone; message is MacroController's, or null */
export function showLogMessage(el, message) {
  if (!message || message.id === said) return;
  said = message.id;
  spot.show(el.closest('.pp-phone') ?? el, message);
}
