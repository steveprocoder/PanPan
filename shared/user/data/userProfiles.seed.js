/* Helper, not on class diagram · seed rows for userProfiles: the one demo user, with the prototype's default settings */

// From the prototype's starting state (prototype-logic.js): notify true, motionOff false, cardsOff false, undoPopOff false, macroOn true
export default [
  {
    userId: 'user-1',
    displayName: null,
    notificationsEnabled: true,
    expiryAlertDays: 3,   // the diagram's default (its note on ExpiryController); the prototype starts at 2
    smartwatchPaired: false,
    headsetPaired: false,
    reducedMotion: false,
    foodCardsEnabled: true,
    undoPromptEnabled: true,
    macroTrackingEnabled: true,
    introSeen: false,
  },
];
