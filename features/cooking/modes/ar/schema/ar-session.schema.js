/* Helper, not on class diagram · schema: the fields of ARSession, one line each (ARCHITECTURE.md section 4) */
export const ARSessionSchema = {
  arSessionId:     { type: 'id' },
  deviceType:      { type: 'text' },
  trackingStatus:  { type: 'text' },
  surfaceAnchorId: { type: 'text' },
  panelPosition:   { type: 'text' },
  // NEW DATAPOINT: add one line here.
};
