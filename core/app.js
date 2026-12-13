/* Helper, not on class diagram · boots the app: loads the features (their plug-ins are checked as they load), registers their routes, then opens Home once it is built */
import { features } from './feature-registry.js';
import { router } from './router.js';

router.mount(document.querySelector('.pp-phone'));
for (const feature of Object.values(features)) router.register(feature.routes);

// Phase 1: load the data through LocalRepository before opening Home.
if (router.has('home')) router.go('home');
