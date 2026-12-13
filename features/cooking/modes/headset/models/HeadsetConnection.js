/* HeadsetConnection «M» · diagram V2 · feature: cooking/headset · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { HeadsetConnectionSchema } from '../schema/headset-connection.schema.js';

/**
 * Fields: HeadsetConnectionSchema in ../schema/headset-connection.schema.js (a new field is one line there).
 */
export class HeadsetConnection extends Model {
  static schema = HeadsetConnectionSchema;
  static collection = 'headsetConnections';

  /** +connect() bool */
  connect() {
    throw new Error('Not built yet: HeadsetConnection.connect');
  }

  /** +disconnect() void */
  disconnect() {
    throw new Error('Not built yet: HeadsetConnection.disconnect');
  }

  /** +reconnect() bool */
  reconnect() {
    throw new Error('Not built yet: HeadsetConnection.reconnect');
  }

  /** +isConnected() bool */
  isConnected() {
    throw new Error('Not built yet: HeadsetConnection.isConnected');
  }
}
