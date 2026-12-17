/* Helper, not on class diagram · the phone mode: cooking step by step on the phone screen; every other mode falls back to it */
import { router } from '../../../../core/router.js';

export default {
  id: 'phone',
  icon: 'list',
  route: 'cook-phone',
  // The session is the shared one (core/services/cooking-session.js), so the screen finds it there
  start: (session) => router.go('cook-phone'),
  // Nothing to let go of: the timers keep running when the screen closes
  stop: () => {},
  fallback: null,
};
