import * as Haptics from "expo-haptics";

// Small taps of feedback for moments that matter. Never let a haptics error
// (unsupported device, simulator) interrupt what the person was doing.

/** A light tap, e.g. saving an item. */
export function tapFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** A success buzz, e.g. a listing going live. */
export function successFeedback() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
