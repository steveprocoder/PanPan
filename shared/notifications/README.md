# Notifications

**Purpose.** Sends alerts to the phone and the watch through one engine. The engine is a mock today: it draws a banner inside the app.

## Files

| File | What it is |
|---|---|
| `services/NotificationService.js` | «M» diagram class: checks the settings, sends, and marks the alert delivered or failed |
| `services/notifier-contract.js` | what every engine provides, and `check(engine)` |
| `services/notifier-config.js` | the switch: `NOTIFIER`, the `ENGINES` map and `makeNotifier()` |
| `services/MockNotifier.js` | MOCK engine |
| `views/banner.js` | `mountBanner(phone)`: the banner over any screen. `core/app.js` mounts it once |

## The engine switch

1. `notifier-config.js` names the engine: `NOTIFIER = 'mock'`.
2. An engine has `name`, `async notify({ kind, icon, title, text })` and `async pair(deviceType, deviceId)`. Both give `true` or `false`.
3. To add a real one (browser notifications, Web Push): a new file beside `MockNotifier.js`, one line in `ENGINES`, and change `NOTIFIER`.

`kind` is `phone`, `watch` or `timer`. Answer `notify()` promptly: Home waits for it as the app opens, so ask for the browser's permission somewhere else (Settings' switch is a good place).

## How an alert is sent

- ExpiryController makes `new NotificationService({ profile })` with the profile it has just loaded, because a model never loads data itself.
- `sendPhoneAlert(alert)` sends when `notificationsEnabled` is on, `sendSmartwatchAlert(alert)` when `smartwatchPaired` is on. Switched off is not a failure: the alert stays `pending`.
- What it says is on the alert already (`alert.words`: `{ icon, title, text }`).
- Delivered: `alert.markDelivered()`. Not delivered: `alert.markFailed()` and `recordFailure(alertId)`, for the session only. Home's chip shows the food either way. An alert the phone got stays delivered when the watch fails.

## Events

| Event | Payload | When |
|---|---|---|
| `notification:shown` | `{ kind, icon, title, text }`, plain strings | MockNotifier "showed" a notification. The banner draws it for 4 seconds, unless `kind` is `watch` |

## Mocks

`MockNotifier` sends nothing outside the app. Pairing takes 1.5 seconds (none when motion is reduced) and always works. `index.html?notify=fail` makes every notification fail.

## Status

Phase 4: built, except `sendTimerAlert` (Phase 5, with the cooking timers).
