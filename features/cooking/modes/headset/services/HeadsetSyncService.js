/* HeadsetSyncService «M» · diagram V2 · feature: cooking/headset · status: stub */

/**
 * MOCK when built (ARCHITECTURE.md section 2): fakes technology the app does not have yet.
 * Links on the diagram:
 *   ◇── HeadsetConnection [1 to 0..*] (aggregation) manages
 *   - - > CookingSession (dependency) transfers state
 */
export class HeadsetSyncService {
  /** +connect(String deviceId) HeadsetConnection */
  connect(deviceId) {
    throw new Error('Not built yet: HeadsetSyncService.connect');
  }

  /** +sendSession(CookingSession session) bool */
  sendSession(session) {
    throw new Error('Not built yet: HeadsetSyncService.sendSession');
  }

  /** +sendStep(RecipeStep step) bool */
  sendStep(step) {
    throw new Error('Not built yet: HeadsetSyncService.sendStep');
  }

  /** +receiveCommand() String */
  receiveCommand() {
    throw new Error('Not built yet: HeadsetSyncService.receiveCommand');
  }

  /** +resync() bool */
  resync() {
    throw new Error('Not built yet: HeadsetSyncService.resync');
  }
}
