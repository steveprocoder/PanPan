/* Helper, not on class diagram · schema: the fields of HeadsetConnection, one line each (ARCHITECTURE.md section 4) */
export const HeadsetConnectionSchema = {
  deviceId:             { type: 'id' },
  deviceName:           { type: 'text' },
  status:               { type: 'text' },
  passthroughAvailable: { type: 'bool' },
  lastSynchronised:     { type: 'datetime' },
  // NEW DATAPOINT: add one line here.
};
