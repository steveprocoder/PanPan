/* SettingsView «V» · diagram V3 · feature: settings · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> SettingsController (association) changes settings
 */
export class SettingsView extends View {
  /** +showSettings(UserProfile profile) void */
  showSettings(profile) {
    throw new Error('Not built yet: SettingsView.showSettings');
  }

  /** +showAlertDaysPicker(int days) void */
  showAlertDaysPicker(days) {
    throw new Error('Not built yet: SettingsView.showAlertDaysPicker');
  }

  /** +showPairingStatus(String deviceType, bool paired) void */
  showPairingStatus(deviceType, paired) {
    throw new Error('Not built yet: SettingsView.showPairingStatus');
  }

  /** +confirmReset() void */
  confirmReset() {
    throw new Error('Not built yet: SettingsView.confirmReset');
  }
}
