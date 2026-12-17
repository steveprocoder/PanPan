/* Helper, not on class diagram · tests for the notification seam: the engine contract and switch, the mock engine, and NotificationService with the settings on and off and when delivery fails */
import { check } from '../services/notifier-contract.js';
import { ENGINES, NOTIFIER, makeNotifier } from '../services/notifier-config.js';
import { MockNotifier } from '../services/MockNotifier.js';
import { NotificationService, failedAlerts } from '../services/NotificationService.js';
import { UserProfile } from '../../user/models/UserProfile.js';
import { on } from '../../../core/event-bus.js';
import { assert, deepEqual, equal, throws } from '../../../tools/assert.js';

const fake = (more = {}) => {
  const sent = [];
  return { name: 'fake', sent, notify: async (message) => { sent.push(message); return true; }, pair: async () => true, ...more };
};
const profile = (more = {}) => new UserProfile({ userId: 'user-1', notificationsEnabled: true, smartwatchPaired: true, ...more });
const words = { icon: 'milk', title: 'PanPan', text: 'Milk goes off tomorrow' };
const alertOf = (alertId) => ({
  alertId, words, deliveryStatus: 'pending',
  markDelivered() { this.deliveryStatus = 'delivered'; },
  markFailed() { this.deliveryStatus = 'failed'; },
});

export function aValidEnginePassesTheContractAndOthersAreRefused() {
  equal(check(fake()).name, 'fake');
  check(new MockNotifier());
  throws(() => check(fake({ notify: undefined })), 'notify is needed');
  throws(() => check(fake({ pair: 'no' })), 'pair is needed');
  throws(() => check(fake({ name: '' })), 'a name is needed');
  throws(() => new NotificationService({ profile: profile(), engine: { name: 'broken' } }));
}

export function theSwitchNamesAnEngineThatExists() {
  equal(NOTIFIER, 'mock');
  assert(ENGINES[NOTIFIER], 'ENGINES has the configured engine');
  equal(makeNotifier().name, 'mock');
}

export async function theMockSaysItWasShownWithPlainStrings() {
  const heard = [];
  const stop = on('notification:shown', (detail) => heard.push(detail));
  equal(await new MockNotifier({ search: '' }).notify({ kind: 'phone', ...words, extra: 1 }), true);
  equal(await new MockNotifier({ search: '?notify=fail' }).notify({ kind: 'phone', ...words }), false);
  stop();
  deepEqual(heard, [{ kind: 'phone', ...words }]);
}

export async function theMockPairsADeviceWithAnId() {
  equal(await new MockNotifier({ pairMs: 0 }).pair('watch', 'mock-watch'), true);
  equal(await new MockNotifier({ pairMs: 0 }).pair('watch', null), false);
}

export async function aPhoneAlertIsSentOnlyWhenNotificationsAreOn() {
  const engine = fake();
  const alert = alertOf('a1');
  equal(await new NotificationService({ profile: profile({ notificationsEnabled: false }), engine }).sendPhoneAlert(alert), false);
  deepEqual([engine.sent.length, alert.deliveryStatus], [0, 'pending'], 'switched off is not a failure');
  equal(await new NotificationService({ profile: profile(), engine }).sendPhoneAlert(alert), true);
  deepEqual(engine.sent, [{ kind: 'phone', ...words }]);
  equal(alert.deliveryStatus, 'delivered');
  equal(await new NotificationService({ engine }).sendPhoneAlert(alertOf('a2')), false, 'no profile, no alert');
}

export async function aWatchAlertIsSentOnlyWhenAWatchIsPaired() {
  const engine = fake();
  equal(await new NotificationService({ profile: profile({ smartwatchPaired: false }), engine }).sendSmartwatchAlert(alertOf('a1')), false);
  equal(engine.sent.length, 0);
  equal(await new NotificationService({ profile: profile(), engine }).sendSmartwatchAlert(alertOf('a1')), true);
  equal(engine.sent[0].kind, 'watch');
}

export async function anAlertThatCannotBeDeliveredIsMarkedFailedAndRecorded() {
  for (const [id, notify] of [['f1', async () => false], ['f2', async () => { throw new Error('no network'); }]]) {
    const alert = alertOf(id);
    equal(await new NotificationService({ profile: profile(), engine: fake({ notify }) }).sendPhoneAlert(alert), false);
    equal(alert.deliveryStatus, 'failed');
    assert(failedAlerts().includes(id));
  }
}

export async function anAlertThePhoneGotStaysDeliveredWhenTheWatchFails() {
  const service = new NotificationService({ profile: profile(), engine: fake({ notify: async ({ kind }) => kind === 'phone' }) });
  const alert = alertOf('a3');
  await service.sendPhoneAlert(alert);
  equal(await service.sendSmartwatchAlert(alert), false);
  equal(alert.deliveryStatus, 'delivered');
}

export async function aTimerAlertNamesItsStep() {
  const engine = fake();
  const service = new NotificationService({ profile: profile({ notificationsEnabled: false }), engine });
  const timer = (instruction) => ({ timerId: 't1', step: { stepNumber: 3, instruction } });
  await service.sendTimerAlert(timer('Simmer for 10 minutes.'));
  deepEqual(engine.sent, [{ kind: 'timer', icon: 'timer', title: 'Time’s up', text: 'Step 3: Simmer for 10 minutes.' }], 'the notifications setting is for food going off');
  await service.sendTimerAlert(timer('x'.repeat(42)));
  equal(engine.sent.at(-1).text, 'Step 3: ' + 'x'.repeat(42));
  await service.sendTimerAlert(timer('x'.repeat(43)));
  equal(engine.sent.at(-1).text, 'Step 3: ' + 'x'.repeat(40) + '…');
  equal(await service.sendTimerAlert(timer('Wait')), undefined);
}

export async function aTimerAlertThatCannotBeDeliveredIsRecorded() {
  for (const [timerId, notify] of [['t-false', async () => false], ['t-throws', async () => { throw new Error('no'); }]]) {
    await new NotificationService({ engine: fake({ notify }) }).sendTimerAlert({ timerId, step: { stepNumber: 1, instruction: 'Wait' } });
    assert(failedAlerts().includes(timerId));
  }
}
