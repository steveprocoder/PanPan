# Expiry

**Purpose.** Use-soon alerts: finds food going off within the alert period (3 days by default, changed in Settings), sends a gentle alert, and offers keep, used up, bin (and replenish) or find a recipe.

## Screens

Use soon (ExpiryAlertView). The Home strip shows the count. See `SCREEN-MAP.md`.

## Diagram classes

ExpiryAlert «M» · ExpiryController «C» · ExpiryAlertView «V».

## Public API (`index.js`)

- `routes`: empty until Phase 4
- `collections`: empty until seed data is ported

## Collections owned

`expiryAlerts`. No seed file yet.

## Events

None yet.

## Mocks

Alerts are sent through NotificationService (`shared/notifications/`, MOCK when built: "Phone notifications" and "Smartwatch" in the prototype's `MOCKS`).

## How to add a datapoint

Add one line to `schema/expiry-alert.schema.js`.

## Status

Phase 0: every class is a stub.
