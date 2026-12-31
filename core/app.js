/* Helper, not on class diagram · boots the app: loads the features (their plug-ins are checked as they load), registers their routes, logs in and loads the account's data (or fills the demo from the seed files), then opens Home (index.html?start=<screen> puts that screen on top of it) */
import { features } from './feature-registry.js';
import { emit, on } from './event-bus.js';
import { followBrowserBack } from './browser-back.js';
import { router } from './router.js';
import { followTitle } from './title-home.js';
import { DATA_SOURCE, EXPLORING, setExploring } from './data/config.js';
import { repository } from './data/LocalRepository.js';
import { signIn } from '../shared/user/controllers/sign-in.js';
import { SHARE_PARAMS, sharedFrom } from '../shared/phone/services/share.js';
import { mountInstallPrompt } from '../shared/phone/views/install-prompt.js';
import { mountTurnUpright } from '../shared/phone/views/turn-upright.js';
import { mountBanner } from '../shared/notifications/views/banner.js';

const phone = document.querySelector('.pp-phone');
const query = new URLSearchParams(location.search);

// index.html?device=se shows the iPhone SE size (panpan.css section 9)
if (query.get('device') === 'se') phone.dataset.device = 'se';

const whenUpright = mountTurnUpright(phone.parentElement); // covers everything while a phone is sideways
router.mount(phone);
followBrowserBack(router, phone); // the browser's or phone's own Back is the screen's Back button
followTitle(router, phone); // a tap on any screen's title goes Home
mountBanner(phone); // notifications slide down over whichever screen is open
for (const feature of Object.values(features)) router.register(feature.routes);

// The link in a "Reset your password" email ends in #reset=<token>. It leaves the address at once, so it isn't kept in the history
const resetToken = new URLSearchParams(location.hash.slice(1)).get('reset');
if (EXPLORING && resetToken) {
  setExploring(false);
  location.reload();
  await new Promise(() => {}); // this page is closing
}
if (resetToken) history.replaceState(null, '', location.pathname + location.search);
addEventListener('hashchange', () => { if (location.hash.startsWith('#reset=')) location.reload(); }); // opened while PanPan is already in this tab

// Shared to PanPan from another app (shared/phone/README.md). It waits for the login, and leaves the address now, so a reload doesn't add it again
const shared = sharedFrom(query);
if (shared) {
  for (const name of SHARE_PARAMS) query.delete(name);
  history.replaceState(null, '', location.pathname + (query.size ? `?${query}` : ''));
}

if (DATA_SOURCE === 'database') {
  on('data:logged-out', () => location.reload()); // the login screen comes back
  on('data:not-saved', () => emit('notification:shown', { kind: 'app', icon: 'kitchen', title: 'Not saved', text: 'Check your connection and try again' }));
  await signIn(phone, {
    resetToken,
    load: () => repository.source.load(),
    explore: () => { setExploring(true); location.reload(); }, // the demo, with no account
  });
} else {
  await repository.source.loadSeeds?.(); // the demo starts from the seed files
}
// A feature that follows other features' events starts listening now that there is data
for (const feature of Object.values(features)) await feature.start?.();
// Settings > Animations: the router and every motion rule follow data-motion on the phone
async function setMotion() {
  const profile = await repository.loadUserProfile('user-1');
  if (profile?.reducedMotion) phone.dataset.motion = 'reduced';
  else delete phone.dataset.motion;
}
on('settings:changed', ({ key }) => { if (key === 'reducedMotion') setMotion(); });
await setMotion();

await whenUpright();
await router.go('home');

// index.html?start=scan-receipt opens that screen on top of Home (the prototype's startScreen), for screens nothing opens yet.
// The other parameters go to the screen: ?start=scan-label&mode=food
const start = query.get('start');
if (start && router.has(start)) {
  await router.go(start, Object.fromEntries([...query].filter(([name]) => !['start', 'device', 'camera', 'scan', 'notify', 'recipes', 'install'].includes(name))));
}
if (shared) await router.go('draft', { link: shared.text, title: shared.title, method: 'share' });

// On a phone's browser: suggest adding PanPan to the Home Screen, until that is closed once. ?install=ios or ?install=android shows it anywhere
mountInstallPrompt(phone, { preview: query.get('install') });
