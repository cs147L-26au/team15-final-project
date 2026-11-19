// In-app accessibility choices layered on top of the phone's own settings.

/** "system" follows the phone's Reduce Motion switch; the others override it. */
export type MotionPreference = "system" | "reduce" | "full";

export type AccessibilityPreferences = {
  motion: MotionPreference;
  /** Short spoken confirmations (e.g. "Saved") for screen reader users. */
  announcements: boolean;
};

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferences = {
  motion: "system",
  announcements: true,
};

export const ACCESSIBILITY_STORAGE_KEY = "selli.accessibility.v1";

/** Map and sheet animations: normal length, or instant when motion is reduced. */
export const MOTION_DURATION_MS = 400;

export function resolveReduceMotion(preference: MotionPreference, systemReduceMotion: boolean): boolean {
  if (preference === "reduce") return true;
  if (preference === "full") return false;
  return systemReduceMotion;
}

/** Reads stored preferences, ignoring anything missing or malformed. */
export function parseAccessibilityPreferences(raw: string | null): AccessibilityPreferences {
  if (!raw) return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof AccessibilityPreferences, unknown>>;
    const motion = value.motion === "reduce" || value.motion === "full" || value.motion === "system"
      ? value.motion
      : DEFAULT_ACCESSIBILITY_PREFERENCES.motion;
    const announcements = typeof value.announcements === "boolean"
      ? value.announcements
      : DEFAULT_ACCESSIBILITY_PREFERENCES.announcements;
    return { motion, announcements };
  } catch {
    return { ...DEFAULT_ACCESSIBILITY_PREFERENCES };
  }
}

/** The phone's text size as a percentage, e.g. 1.235 → "124%". */
export function formatFontScale(scale: number): string {
  if (!Number.isFinite(scale) || scale <= 0) return "100%";
  return `${Math.round(scale * 100)}%`;
}

/** What a screen reader says after a filter or search changes the results. */
export function resultsAnnouncement(count: number, noun = "listing"): string {
  if (count === 0) return `No ${noun}s found`;
  return `${count} ${count === 1 ? noun : `${noun}s`} found`;
}
