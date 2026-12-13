# Settings

**Purpose.** Your preferences: use-soon alert period and notifications, pairing a smartwatch or headset, reduced motion, food cards, the undo prompt, macro tracking and daily goals, what is mocked, and resetting the demo.

## Screens

Settings (SettingsView; the daily goals are MacroGoalView from macros). See `SCREEN-MAP.md`.

## Diagram classes

SettingsController «C» · SettingsView «V». It manages UserProfile (`shared/user/`).

## Public API (`index.js`)

- `routes`: empty until Phase 4
- `collections`: empty (UserProfile's `userProfiles` collection is registered and seeded in `shared/collections.js`)

## Collections owned

None of its own.

## Events

None yet.

## Mocks

Phone notifications and smartwatch pairing (MOCK when built, through NotificationService); headset pairing through HeadsetSyncService (MOCK).

## How to add a datapoint

A new preference is one line in `shared/user/schema/user-profile.schema.js`.

## Status

Phase 0: every class is a stub.
