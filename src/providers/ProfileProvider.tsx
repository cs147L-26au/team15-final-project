import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  fetchOrCreateProfile,
  getAvatarUrl,
  type Profile,
  removeAvatarFile,
  updateProfile,
  uploadAvatar,
} from "../lib/profile";
import { useAuth } from "./AuthProvider";

type ProfileContextValue = {
  avatarUrl: string | null;
  error: string | null;
  isLoading: boolean;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  removeAvatar: () => Promise<void>;
  saveProfileDetails: (details: ProfileDetails) => Promise<void>;
  setAvatarFromFile: (fileUri: string, mimeType?: string) => Promise<void>;
};

type ProfileDetails = {
  displayName: string;
  contactEmail: string | null;
  /** Leave out to keep the saved phone number as it is. */
  contactPhone?: string | null;
  paymentMethods: string[];
  venmoUsername: string | null;
  /** Left out to keep the current preference. */
  preferredPayment?: string | null;
};

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

export function ProfileProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const applyProfile = useCallback(async (next: Profile) => {
    setProfile(next);
    setAvatarUrl(next.avatar_path ? await getAvatarUrl(next.avatar_path) : null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      await applyProfile(await fetchOrCreateProfile(user));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your profile.");
    } finally {
      setIsLoading(false);
    }
    // Only the user's identity should trigger a reload, not token refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, applyProfile]);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setAvatarUrl(null);
      setError(null);
      return;
    }
    void refreshProfile();
  }, [userId, refreshProfile]);

  const saveProfileDetails = useCallback(
    async ({ displayName, contactEmail, contactPhone, paymentMethods, venmoUsername, preferredPayment }: ProfileDetails) => {
      if (!userId) throw new Error("Sign in again to update your profile.");
      await applyProfile(
        await updateProfile(userId, {
          display_name: displayName.trim(),
          contact_email: contactEmail,
          ...(contactPhone === undefined ? {} : { contact_phone: contactPhone }),
          payment_methods: paymentMethods,
          venmo_username: venmoUsername,
          ...(preferredPayment !== undefined ? { preferred_payment: preferredPayment } : {}),
        }),
      );
    },
    [userId, applyProfile],
  );

  const setAvatarFromFile = useCallback(
    async (fileUri: string, mimeType?: string) => {
      if (!userId) throw new Error("Sign in again to update your profile.");
      const previousPath = profile?.avatar_path ?? null;
      const path = await uploadAvatar(userId, fileUri, mimeType);
      try {
        await applyProfile(await updateProfile(userId, { avatar_path: path }));
      } catch (saveError) {
        await removeAvatarFile(path);
        throw saveError;
      }
      if (previousPath) await removeAvatarFile(previousPath);
    },
    [userId, profile?.avatar_path, applyProfile],
  );

  const removeAvatar = useCallback(async () => {
    if (!userId) throw new Error("Sign in again to update your profile.");
    const previousPath = profile?.avatar_path ?? null;
    await applyProfile(await updateProfile(userId, { avatar_path: null }));
    if (previousPath) await removeAvatarFile(previousPath);
  }, [userId, profile?.avatar_path, applyProfile]);

  const value = useMemo(
    () => ({
      avatarUrl,
      error,
      isLoading,
      profile,
      refreshProfile,
      removeAvatar,
      saveProfileDetails,
      setAvatarFromFile,
    }),
    [avatarUrl, error, isLoading, profile, refreshProfile, removeAvatar, saveProfileDetails, setAvatarFromFile],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error("useProfile must be used inside ProfileProvider");
  }
  return context;
}
