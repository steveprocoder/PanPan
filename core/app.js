/* Helper, not on class diagram · boots the app: loads the features (their plug-ins are checked as they load), registers their routes, fills the data source from the seed files, then opens Home (index.html?start=<screen> puts that screen on top of it) */
import { features } from './feature-registry.js';
import { on } from './event-bus.js';
import { router } from './router.js';
import { repository } from './data/LocalRepository.js';
import { mountBanner } from '../shared/notifications/views/banner.js';

const phone = document.querySelector('.pp-phone');
const query = new URLSearchParams(location.search);

// index.html?device=se shows the iPhone SE size (panpan.css section 9)
if (query.get('device') === 'se') phone.dataset.device = 'se';

router.mount(phone);
mountBanner(phone); // notifications slide down over whichever screen is open
for (const feature of Object.values(features)) router.register(feature.routes);

// The data source starts from the seed files (HardcodedDataSource; a database source would have none to load)
await repository.source.loadSeeds?.();
// A feature that follows other features' events starts listening now that there is data
for (const feature of Object.values(features)) feature.start?.();
// Settings > Animations: the router and every motion rule follow data-motion on the phone
async function setMotion() {
  const profile = await repository.loadUserProfile('user-1');
  if (profile?.reducedMotion) phone.dataset.motion = 'reduced';
  else delete phone.dataset.motion;
}
on('settings:changed', ({ key }) => { if (key === 'reducedMotion') setMotion(); });
await setMotion();

await router.go('home');

// index.html?start=scan-receipt opens that screen on top of Home (the prototype's startScreen), for screens nothing opens yet.
// The other parameters go to the screen: ?start=scan-label&mode=food
const start = query.get('start');
if (start && router.has(start)) {
  await router.go(start, Object.fromEntries([...query].filter(([name]) => !['start', 'device', 'camera', 'scan', 'notify', 'recipes'].includes(name))));
}
