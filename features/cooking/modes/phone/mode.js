/* Helper, not on class diagram · the phone mode: cooking step by step on the phone screen; every other mode falls back to it */

export default {
  id: 'phone',
  icon: 'list',
  route: 'cook-phone',
  start: (session) => {
    throw new Error('Not built yet: phone mode.start');
  },
  stop: () => {
    throw new Error('Not built yet: phone mode.stop');
  },
  fallback: null,
};
