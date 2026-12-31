# Settings

**Purpose.** Your preferences: animations, food cards, the Undo pop-up, macro tracking, recipe requests, what PanPan has learned from the recipes you turned down, use-soon alerts and their period, pairing a smartwatch, what is mocked, and resetting the demo.

## Screens

Settings (route `settings`, SettingsView). The daily goals (MacroGoalView, from macros) are inside its Macro tracking card while that is on. See `SCREEN-MAP.md`.

## Diagram classes

SettingsController «C» · SettingsView «V». It manages UserProfile (`shared/user/`).

## Public API (`index.js`)

- `routes`: `settings`
- `collections`: none (`userProfiles` is registered and seeded in `shared/collections.js`)

## Collections owned

None of its own.

## Events

| Event | Payload | When |
|---|---|---|
| `settings:changed` | `{ key }` | a setting was saved. `key` is the UserProfile field: `reducedMotion`, `foodCardsEnabled`, `undoPromptEnabled`, `macroTrackingEnabled`, `notificationsEnabled`, `expiryAlertDays`, `recipeRequests`, `recipeTurnedDown` or `smartwatchPaired`. `core/app.js` sets `data-motion` from `reducedMotion`; Home refreshes |
| `settings:reset` | `{}` | Reset demo put the seeds back. The view then opens the app again |

It listens for nothing.

## How it works

- **My account** and Log out are there when someone is logged in (`shared/user/README.md`). Reset demo is then **Start again**: it empties the account in the database for good (`source.clear()`).
- Exploring without an account, that card offers **Log in** instead, and Reset demo stays.
- Each change loads the profile, changes it through UserProfile, saves it and emits. Changes wait for each other, so quick taps can't overwrite one another. The alert period shows the newest tap at once, and goes back if it couldn't be saved.
- Screens below Settings show a change when they are back on top (`resume()`).
- **Animations** shows the opposite of `reducedMotion`.
- **Alert me** goes from 1 to 7 days; `UserProfile.setExpiryAlertDays` refuses anything else.
- **Recipe requests** are wishes for "Make something up", such as "Don't mix fish and cheese": at most 10, each at most 80 characters, in the profile's `recipeRequests`. The backend reads them there. Gemini gets all of them, and the clear ones are also checked in code (`backend/README.md`, "Making recipes up"). The demo keeps them, but its canned recipes don't use them.
- **What PanPan has learned** counts the made-up recipes in the profile's `recipeTurnedDown` (`features/recipes/README.md`). Forget empties it.
- **Pairing** calls the notification engine's `pair('watch', id)`, then `UserProfile.pairSmartwatch(id)`. Unpairing is `pairSmartwatch(null)`. The watch face shows the food to use soonest; it doesn't know which food you kept in Use soon.
- **Reset demo** asks first, then calls `repository.source.clear()` if the source has it, else `loadSeeds?.()`, as `core/app.js` does at the start. The app opens again with no query in its address, so what is only kept for the session (picks, kept food, alerts, learned corrections) starts again too.

## Mocks

- `data/mocks.js` is the "What's mocked" list (the prototype's `MOCKS`). Change a row there when a mock becomes real.
- Pairing a watch is MOCK (`shared/notifications/`). The headset comes in Phase 7.

## How to add a datapoint

A new preference is one line in `shared/user/schema/user-profile.schema.js`.

## Status

Phase 4: built, except `pairHeadset` (Phase 7). Phase 6: the daily goals. The prototype's "Preview alert" button and "Show mock labels" switch are left out: V4 has no link or field for them.
