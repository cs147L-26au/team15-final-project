import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type * as NotificationsModule from "expo-notifications";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

// Two ways an alert reaches someone:
// - Push, sent by the database (works with Selli closed). Needs a build with
//   push set up and a real phone; Expo Go on Android and simulators can't.
// - In-app, sent by Selli itself while it's open (PushNotificationsBridge),
//   used whenever push isn't available so alerts still work in Expo Go.
// Builds made before expo-notifications was added don't include the native
// module at all; then everything here reports "unavailable" instead of crashing.
function loadNotifications(): typeof NotificationsModule | null {
  if (Platform.OS === "web") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-notifications") as typeof NotificationsModule;
  } catch {
    return null;
  }
}

export const Notifications = loadNotifications();

const TOKEN_STORAGE_KEY = "@selli/push-token";

export type PushStatus =
  /** Push is on and this phone is registered: alerts arrive even when Selli is closed. */
  | "enabled"
  /** Notifications are allowed, but this phone can't get push: alerts show while Selli is open. */
  | "inApp"
  /** We haven't asked yet. */
  | "undetermined"
  /** The person said no; only phone Settings can turn them back on. */
  | "denied"
  /** This build can't show notifications at all. */
  | "unavailable";

let currentStatus: PushStatus | null = null;
const listeners = new Set<(status: PushStatus) => void>();

function setStatus(status: PushStatus) {
  currentStatus = status;
  listeners.forEach((listener) => listener(status));
  return status;
}

/** Hear about permission and registration changes, e.g. to start in-app alerts. */
export function onPushStatusChange(listener: (status: PushStatus) => void) {
  listeners.add(listener);
  if (currentStatus) listener(currentStatus);
  return () => {
    listeners.delete(listener);
  };
}

/** Why alerts only show while Selli is open (or not at all) on this phone. */
export function limitedReason(status: PushStatus) {
  if (status === "unavailable") {
    return "This version of Selli can't show notifications. Install the latest build to get alerts.";
  }
  if (isRunningInExpoGo()) {
    return "You're in Expo Go, so alerts show only while Selli is open. The development build gets them even when it's closed.";
  }
  return "This device can't get push notifications, so alerts show only while Selli is open.";
}

/** Show alerts while Selli is open too, and set up Android's notification channel. */
export function configureNotifications() {
  if (!Notifications) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    void Notifications.setNotificationChannelAsync("default", {
      name: "Item alerts",
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => {});
  }
}

async function getPushToken(): Promise<string | null> {
  // Expo Go on Android throws for push; skip straight to in-app alerts.
  if (!Notifications || (isRunningInExpoGo() && Platform.OS === "android")) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (error) {
    // Simulators, and builds without push credentials, can't get a token.
    if (__DEV__) console.log("No push token, using in-app alerts:", error);
    return null;
  }
}

/**
 * Register this phone for the signed-in person's alerts. Asks for permission
 * only when `ask` is true, so it can also run silently at launch to keep the
 * token fresh.
 */
export async function enablePushNotifications(client: Client, { ask }: { ask: boolean }): Promise<PushStatus> {
  if (!Notifications) return setStatus("unavailable");

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted" && ask) {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== "granted") return setStatus(status === "denied" ? "denied" : "undetermined");

  const token = await getPushToken();
  if (!token) return setStatus("inApp");

  const { error } = await client.rpc("register_push_token", {
    push_token: token,
    device_platform: Platform.OS === "ios" ? "ios" : "android",
  });
  if (error) {
    // Still show alerts while Selli is open, e.g. before the migration is applied.
    console.warn("Unable to register for push:", error.message);
    return setStatus("inApp");
  }
  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token).catch(() => {});
  return setStatus("enabled");
}

/** Stop sending this person's alerts to this phone. Call before signing out. */
export async function unregisterPushToken(client: Client) {
  currentStatus = null;
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY).catch(() => null);
  if (!token) return;
  const { error } = await client.rpc("unregister_push_token", { push_token: token });
  if (error) console.warn("Unable to unregister push token:", error.message);
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY).catch(() => {});
}

type AlertContent = { title: string; body: string; data: Record<string, unknown> };

/** Show an alert from Selli itself, now or after a few seconds. */
export async function showLocalAlert(content: AlertContent, delaySeconds = 0) {
  if (!Notifications) return;
  await Notifications.scheduleNotificationAsync({
    content: { ...content, sound: "default" },
    trigger:
      delaySeconds > 0
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: delaySeconds }
        : null,
  });
}

/** The listing a tapped notification points at, if any. */
export function listingIdFromNotification(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const { type, listingId } = data as { type?: unknown; listingId?: unknown };
  return type === "listing_alert" && typeof listingId === "string" ? listingId : null;
}
