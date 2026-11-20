import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "@supabase/supabase-js";

import { supabase } from "./supabase";

// Onboarding is saved on the account (Supabase user metadata), so someone who
// finished it once never sees it again, even on a new phone or after reinstalling.
// A copy is also kept on this device so the app still opens offline.
const METADATA_KEY = "onboarding_completed_at";
const keyFor = (userId: string) => `@selli/onboarding-complete/${userId}`;

// In-memory cache so screens see a just-finished onboarding without a re-read.
const cache = new Map<string, boolean>();

function completedOnAccount(user: User) {
  return Boolean(user.user_metadata?.[METADATA_KEY]);
}

async function saveToAccount(completedAt: string) {
  try {
    await supabase.auth.updateUser({ data: { [METADATA_KEY]: completedAt } });
  } catch {
    // Kept on this device; the next finished check will retry.
  }
}

export function cachedOnboardingStatus(user: User) {
  if (completedOnAccount(user)) return true;
  return cache.get(user.id);
}

export async function hasCompletedOnboarding(user: User) {
  if (completedOnAccount(user)) {
    cache.set(user.id, true);
    return true;
  }
  const cached = cache.get(user.id);
  if (cached !== undefined) return cached;
  try {
    const completedAt = await AsyncStorage.getItem(keyFor(user.id));
    const completed = completedAt !== null;
    cache.set(user.id, completed);
    // Finished on this phone before onboarding was saved to accounts: copy it over.
    if (completed) void saveToAccount(completedAt);
    return completed;
  } catch {
    // If storage is unavailable, do not trap the user in onboarding.
    return true;
  }
}

export async function markOnboardingComplete(userId: string) {
  cache.set(userId, true);
  const completedAt = new Date().toISOString();
  try {
    await AsyncStorage.setItem(keyFor(userId), completedAt);
  } catch {
    // The in-memory flag still lets them into the app this session.
  }
  await saveToAccount(completedAt);
}
