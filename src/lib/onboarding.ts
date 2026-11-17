import AsyncStorage from "@react-native-async-storage/async-storage";

// Stored per account on this device, so a shared phone still onboards each user.
const keyFor = (userId: string) => `@selli/onboarding-complete/${userId}`;

// In-memory cache so screens see a just-finished onboarding without a re-read.
const cache = new Map<string, boolean>();

export function cachedOnboardingStatus(userId: string) {
  return cache.get(userId);
}

export async function hasCompletedOnboarding(userId: string) {
  const cached = cache.get(userId);
  if (cached !== undefined) return cached;
  try {
    const completed = (await AsyncStorage.getItem(keyFor(userId))) !== null;
    cache.set(userId, completed);
    return completed;
  } catch {
    // If storage is unavailable, do not trap the user in onboarding.
    return true;
  }
}

export async function markOnboardingComplete(userId: string) {
  cache.set(userId, true);
  try {
    await AsyncStorage.setItem(keyFor(userId), new Date().toISOString());
  } catch {
    // The in-memory flag still lets them into the app this session.
  }
}
