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
| `views/message.js` | the message after a change, with Undo, for 3.2 seconds: `messageSpot()` gives `{ show(host, message, ms), hide(), id }`, one message at a time |

## The engine switch

1. `notifier-config.js` names the engine: `NOTIFIER = 'mock'`.
2. An engine has `name`, `async notify({ kind, icon, title, text })` and `async pair(deviceType, deviceId)`. Both give `true` or `false`.
3. To add a real one (browser notifications, Web Push): a new file beside `MockNotifier.js`, one line in `ENGINES`, and change `NOTIFIER`.

`kind` is `phone`, `watch` or `timer`. Answer `notify()` promptly: Home waits for it as the app opens, so ask for the browser's permission somewhere else (Settings' switch is a good place).

## How an alert is sent

- ExpiryController makes `new NotificationService({ profile })` with the profile it has just loaded, because a model never loads data itself.
- `sendPhoneAlert(alert)` sends when `notificationsEnabled` is on, `sendSmartwatchAlert(alert)` when `smartwatchPaired` is on. Switched off is not a failure: the alert stays `pending`.
- What it says is on the alert already (`alert.words`: `{ icon, title, text }`).
- `sendTimerAlert(timer)` says "Time’s up" and the timer's step (`timer.step`), cut to 40 characters when it is longer than 42. CookingController sends it. It doesn't depend on the notifications setting, which is for food going off, so it needs no profile. If it fails, only `recordFailure(timerId)` remembers it.
- Delivered: `alert.markDelivered()`. Not delivered: `alert.markFailed()` and `recordFailure(alertId)`, for the session only. Home's chip shows the food either way. An alert the phone got stays delivered when the watch fails.

## Events

| Event | Payload | When |
|---|---|---|
| `notification:shown` | `{ kind, icon, title, text }`, plain strings | MockNotifier "showed" a notification. The banner draws it for 4 seconds, unless `kind` is `watch` |
| `notification:shown` with `kind: 'app'` | the same | `core/app.js` says a change wasn't saved. The app's own message, so the banner has no Mock badge |

## Mocks

`MockNotifier` sends nothing outside the app. Pairing takes 1.5 seconds (none when motion is reduced) and always works. `index.html?notify=fail` makes every notification fail.

## Status

Built: Phase 4, and `sendTimerAlert` in Phase 5.
