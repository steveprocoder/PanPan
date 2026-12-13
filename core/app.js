/* Helper, not on class diagram · boots the app: loads the features (their plug-ins are checked as they load), registers their routes, fills the data source from the seed files, then opens Home */
import { features } from './feature-registry.js';
import { router } from './router.js';
import { repository } from './data/LocalRepository.js';

const phone = document.querySelector('.pp-phone');

// index.html?device=se shows the iPhone SE size (panpan.css section 9)
if (new URLSearchParams(location.search).get('device') === 'se') phone.dataset.device = 'se';

router.mount(phone);
for (const feature of Object.values(features)) router.register(feature.routes);

// The data source starts from the seed files (HardcodedDataSource; a database source would have none to load)
await repository.source.loadSeeds?.();
await router.go('home');
