import type { User } from "@supabase/supabase-js";
import { File } from "expo-file-system";

import type { Tables } from "./database.types";
import { supabase } from "./supabase";

export type Profile = Tables<"profiles">;

export const DISPLAY_NAME_MAX_LENGTH = 60;
const MEDIA_BUCKET = "marketplace-media";
const AVATAR_URL_TTL_SECONDS = 60 * 60;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/heic": "heic",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Supabase returns plain error objects; wrap them so screens can show the
// real message instead of a generic fallback.
function toError(error: { message?: string }) {
  return error instanceof Error ? error : new Error(error.message || "Something went wrong.");
}

export function defaultDisplayName(user: User) {
  const fromEmail = user.email?.split("@")[0]?.trim() ?? "";
  return (fromEmail || "Selli seller").slice(0, DISPLAY_NAME_MAX_LENGTH);
}

export function validateDisplayName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Display name is required.";
  if (trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
    return `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

/**
 * Loads the signed-in user's profile, creating it on first sign-in.
 * Profiles are not created by a database trigger, so the app owns this step.
 */
export async function fetchOrCreateProfile(user: User): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw toError(error);
  if (data) return data;

  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: user.id, display_name: defaultDisplayName(user) })
    .select()
    .single();

  if (insertError?.code === "23505") {
    // Another screen created the row first; read the winner.
    const { data: existing, error: refetchError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (refetchError) throw toError(refetchError);
    return existing;
  }
  if (insertError) throw toError(insertError);
  return created;
}

export async function updateProfile(
  userId: string,
  changes: {
    avatar_path?: string | null;
    contact_email?: string | null;
    contact_phone?: string | null;
    display_name?: string;
    payment_methods?: string[];
    venmo_username?: string | null;
    preferred_payment?: string | null;
  },
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(changes)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw toError(error);
  return data;
}

/**
 * Whether the person has a listing a buyer could still ask about (not sold).
 * Returns false if the check fails, so callers never block on a network error.
 */
export async function hasItemsForSale(userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .neq("status", "sold");
  return !error && (count ?? 0) > 0;
}

export async function uploadAvatar(
  userId: string,
  fileUri: string,
  mimeType = "image/jpeg",
): Promise<string> {
  const extension = EXTENSION_BY_MIME[mimeType];
  if (!extension) {
    throw new Error("Choose a JPEG, PNG, WebP, or HEIC photo.");
  }

  const file = new File(fileUri);
  if (!file.exists || file.size === 0) throw new Error("That photo is no longer available. Please choose it again.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose a profile photo smaller than 10 MB.");
  const body = await file.arrayBuffer();
  const path = `${userId}/avatars/${Date.now()}.${extension}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, body, { contentType: mimeType });
  if (error) throw toError(error);
  return path;
}

export async function removeAvatarFile(path: string) {
  // Best effort: a leftover file is harmless, so failures are not surfaced.
  await supabase.storage.from(MEDIA_BUCKET).remove([path]);
}

export async function getAvatarUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, AVATAR_URL_TTL_SECONDS);
  if (error) return null;
  return data.signedUrl;
}
