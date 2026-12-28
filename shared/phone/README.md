# Phone (shared)

**Purpose.** PanPan as an app on a real phone: its icon, installing it, and staying upright.

## Files

| File | What it is |
|---|---|
| `services/install.js` | which phone this is, the browser's install offer, and remembering that the pop-up was closed (`localStorage`) |
| `services/share.js` | what another app shared to PanPan, and the link of the iPhone shortcut |
| `services/timer-sound.js` | `ready()` in the tap that starts a timer, `ring()` when it is up. The browser makes the sound; there is no file |
| `services/keep-awake.js` | `keepAwake(on)`: the screen stays on while a cooking timer runs (needs https, or localhost) |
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

## Sharing to PanPan from TikTok, a browser ...

Both ways open PanPan at `/?share-url=...&share-text=...&share-title=...`. `core/app.js` takes that out of the address, waits for the login and opens Check recipe with the link (`features/recipes/sources/reel-import/`). Without either, the link can be pasted on Saved.

**Android:** PanPan is in the Share menu once it is installed from Chrome (`share_target` in `app.webmanifest`). It needs https, so it can't be tried over the LAN. An app installed before this was added gets it when Chrome updates it, within a day or so, or straight away if it is installed again.

**iPhone:** Apple doesn't let web apps into the Share menu, so it takes a shortcut. Make it once, in the Shortcuts app:

1. New shortcut, named "PanPan". In its details (ⓘ), turn on **Show in Share Sheet**. At the top, let it receive **URLs** and **Text** only.
2. Add **URL Encode**, with **Shortcut Input**.
3. Add **Open URLs** with `https://panpanapp.co.uk/?share-text=` followed by the **URL Encoded Text**.
4. Share the shortcut with **Copy iCloud Link**, and put that link in `IPHONE_SHORTCUT` in `services/share.js`. iPhones then get an "Add PanPan to your Share menu" button on Saved, under Add a recipe (Video or post, or Website). It is set now; a changed shortcut gets a new link.

The shortcut opens Safari, not the PanPan on the Home Screen. Those two keep their logins apart, so you log in once in Safari; the recipe is in the same account.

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
