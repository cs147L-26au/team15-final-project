import { router } from "expo-router";
import { useEffect } from "react";
import { Alert } from "react-native";

import { hasContactMethod } from "../lib/contact-seller";
import { hasItemsForSale } from "../lib/profile";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";

// Ask once per account each time Selli starts, not on every tab switch.
const askedThisLaunch = new Set<string>();

/**
 * Sellers who posted before a contact method was required may have items for
 * sale that buyers can't ask about. When that's the case, ask them to add an
 * email or phone number. Renders nothing.
 */
export default function ContactInfoReminder() {
  const { user } = useAuth();
  const { profile, saveProfileDetails } = useProfile();

  const userId = user?.id;
  const ready = Boolean(userId && profile && profile.id === userId);
  const reachable = profile ? hasContactMethod(profile) : true;

  useEffect(() => {
    if (!ready || reachable || !userId || askedThisLaunch.has(userId)) return;
    askedThisLaunch.add(userId);
    let active = true;

    void hasItemsForSale(userId).then((forSale) => {
      if (!active || !forSale || !profile) return;
      const accountEmail = user?.email ?? null;
      const useAccountEmail = () =>
        void saveProfileDetails({
          displayName: profile.display_name,
          contactEmail: accountEmail,
          paymentMethods: profile.payment_methods,
          venmoUsername: profile.venmo_username,
        }).catch(() => {
          Alert.alert("Couldn't save your email", "Add an email or phone number in Edit profile.");
        });

      Alert.alert(
        "Buyers can't reach you",
        "You have items for sale, but no email or phone number on your profile, so buyers have no way to contact you.",
        [
          { text: "Later", style: "cancel" },
          ...(accountEmail ? [{ text: `Use ${accountEmail}`, onPress: useAccountEmail }] : []),
          { text: "Add email or phone", onPress: () => router.push("/edit-profile") },
        ],
      );
    });

    return () => {
      active = false;
    };
    // Re-run when the profile finishes loading or its contact details change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, reachable, userId]);

  return null;
}
