/* Helper, not on class diagram · TEMPLATE: a new cooking mode. Copy this folder to features/cooking/modes/<id>/, fill every field, then add it to core/modes.js */

export default {
  id: 'my-mode',                     // short name
  icon: 'cooking',                   // a PanPan.Emoji name
  route: 'cook-my-mode',             // the name of its cooking screen
  start: (session) => {},            // start guiding a CookingSession
  stop: () => {},                    // stop guiding
  fallback: 'phone',                 // the mode to use if this one fails, or null
};
