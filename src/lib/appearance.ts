// Light, dark, or follow the phone. Kept free of app imports for Node tests.

export type AppearancePreference = "system" | "light" | "dark";
export type ColorScheme = "light" | "dark";

export const APPEARANCE_STORAGE_KEY = "@selli/appearance";

export const APPEARANCE_OPTIONS: { value: AppearancePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function parseAppearance(value: string | null | undefined): AppearancePreference {
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

/** The scheme to draw: your choice, or the phone's when you chose System. */
export function resolveScheme(preference: AppearancePreference, system: string | null | undefined): ColorScheme {
  if (preference === "light" || preference === "dark") return preference;
  return system === "dark" ? "dark" : "light";
}
