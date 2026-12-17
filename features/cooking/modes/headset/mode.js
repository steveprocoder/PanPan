/* Helper, not on class diagram · the headset mode: cooking with the steps on a paired headset's panel (MOCK when built) */

export default {
  id: 'headset',
  icon: 'headset',
  route: 'cook-headset',
  start: (session) => {
    throw new Error('Not built yet: headset mode.start');
  },
  stop: () => {
    throw new Error('Not built yet: headset mode.stop');
  },
  fallback: 'phone',
};
