/* Helper, not on class diagram · the notification engine contract: what every engine (the mock today, a real one later) provides; check(engine) throws if something is missing */

/**
 * @typedef {Object} Notifier
 * @property {string} name   the engine's name ('mock')
 * @property {(message: { kind: 'phone'|'watch'|'timer', icon: string, title: string, text: string }) => Promise<boolean>} notify
 *                           show a notification; false if it could not be delivered
 * @property {(deviceType: 'watch'|'headset', deviceId: string) => Promise<boolean>} pair   pair a device; false if it didn't work
 *
 * An engine only delivers. What to say, and whether the user wants it, is decided before it is called (NotificationService and the
 * controllers), so an engine can be swapped without touching them. Every engine is async, as a real one always is (CLAUDE.md rule 6).
 *
 * To add a real engine (browser notifications, Web Push): a new file beside MockNotifier.js that follows this contract, one line in
 * ENGINES in notifier-config.js, and its name in NOTIFIER there.
 */
export function check(engine) {
  if (typeof engine?.name !== 'string' || !engine.name) throw new Error('A notification engine needs a name');
  for (const method of ['notify', 'pair']) {
    if (typeof engine[method] !== 'function') throw new Error(`Notification engine '${engine.name}' needs ${method}()`);
  }
  return engine;
}
