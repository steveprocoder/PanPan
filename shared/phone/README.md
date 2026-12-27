# Phone (shared)

**Purpose.** PanPan as an app on a real phone: its icon, installing it, and staying upright.

## Files

| File | What it is |
|---|---|
| `services/install.js` | which phone this is, the browser's install offer, and remembering that the pop-up was closed (`localStorage`) |
| `views/install-prompt.js` | `mountInstallPrompt(phone)`: the pop-up at the bottom |
| `views/turn-upright.js` | `mountTurnUpright(shell)`: "Turn your phone upright" |
| `tests/phone.test.js` | tests |

The name, icons and colours of the installed app are in `design-system/assets/app.webmanifest`, which `index.html` links.

## How it works

- **The pop-up** shows over Home in a phone's browser. ✕ closes it for good on that phone. It never shows on a computer or in the installed app.
- **Android** (Chrome) can offer to install by itself: the pop-up then has an Install button instead of the steps. **iPhones** never do, so they always get the steps.
- **To look at it on a computer:** `index.html?install=ios` or `?install=android`.
- **Sideways:** the manifest keeps the installed app upright on Android. An iPhone, or any browser tab, can't be locked, so a phone held sideways shows "Turn your phone upright" and goes back to the same screen afterwards. The rule is in `panpan.css` section 9.
- PanPan has no service worker: it needs a connection to open.

## Icons

All in `design-system/assets/`, drawn from `panpan-logo.png`. If the logo changes, make them all again.

| File | Used for |
|---|---|
| `favicon.png` | the browser tab: the logo alone |
| `app-icon-180.png` | iPhone Home Screen: on a cream square (iOS rounds it) |
| `app-icon-192.png`, `app-icon-512.png` | Android and computers: on a cream square with round corners |
| `app-icon-maskable-512.png` | Android, which cuts its own shape: more cream around the logo |

## Diagram classes, collections and events

None: these are helpers, not on the class diagram.
