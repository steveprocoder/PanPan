/* Helper, not on class diagram · schema: the fields of UserProfile, one line each (ARCHITECTURE.md section 4) */
export const UserProfileSchema = {
  userId:               { type: 'id' },
  displayName:          { type: 'text' },
  notificationsEnabled: { type: 'bool' },
  expiryAlertDays:      { type: 'int' },
  smartwatchPaired:     { type: 'bool' },
  headsetPaired:        { type: 'bool' },
  reducedMotion:        { type: 'bool' },
  foodCardsEnabled:     { type: 'bool' },
  undoPromptEnabled:    { type: 'bool' },
  macroTrackingEnabled: { type: 'bool' },
  introSeen:            { type: 'bool' },
  recipeRequests:       { type: 'list', of: 'text' },   // wishes for "Make something up". Not on V4 (approved: a change for the team to draw)
  recipeTurnedDown:     { type: 'list', of: 'map' },    // { title, familyIds, minutes, reason: 'mix' | 'long' | 'taste' | null, at: ISO date and time }, the newest last. Not on V4 (approved)
  // NEW DATAPOINT: add one line here.
};
