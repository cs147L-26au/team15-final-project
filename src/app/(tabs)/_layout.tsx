import { Redirect, router, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';

import ContactInfoReminder from '../../components/ContactInfoReminder';
import { FullScreenLoader } from '../../components/ui';
import { cachedOnboardingStatus, hasCompletedOnboarding } from '../../lib/onboarding';
import { takeSharedListing } from '../../lib/share-listing';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from "../../providers/ThemeProvider";
import { fonts } from '../../theme';

export default function TabsLayout() {
  const { colors } = useTheme();
  const { isGuest, isLoading, session } = useAuth();
  const user = session?.user ?? null;
  const userId = user?.id ?? null;
  const [onboarded, setOnboarded] = useState<boolean | undefined>(() =>
    user ? cachedOnboardingStatus(user) : undefined,
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    setOnboarded(cachedOnboardingStatus(user));
    void hasCompletedOnboarding(user).then((done) => {
      if (active) setOnboarded(done);
    });
    return () => {
      active = false;
    };
    // Re-check only when the account changes, not on every token refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Open a listing someone shared, now that they're signed in and past onboarding.
  useEffect(() => {
    if (!userId || !onboarded) return;
    const sharedId = takeSharedListing();
    if (sharedId) router.push({ pathname: '/item-detail', params: { id: sharedId } });
  }, [userId, onboarded]);

  if (isLoading || (userId && onboarded === undefined)) {
    return <FullScreenLoader label="Loading Selli…" />;
  }

  if (!session && !isGuest) {
    return <Redirect href="/sign-in" />;
  }

  // Each account sees the welcome tour and community norms once, on any device.
  if (userId && !onboarded) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <>
      {userId ? <ContactInfoReminder /> : null}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.link,
          tabBarInactiveTintColor: colors.textMuted,
          // No fixed height: the tab bar sizes itself to the safe area and the text size.
          tabBarStyle: {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
          // The tab bar draws its own labels, so it gets the brand font by name.
          tabBarLabelStyle: {
            fontFamily: fonts.semibold,
            fontSize: 11,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Browse',
            // Outline at rest, filled when selected.
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color as string | undefined} />
            ),
          }}
        />
        {/* Your listings are on Me now; this route only redirects old links there. */}
        <Tabs.Screen name="my-items" options={{ href: null }} />
        <Tabs.Screen
          name="map"
          options={{
            title: 'Map',
            // Outline at rest, filled when selected.
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? 'map' : 'map-outline'} size={size} color={color as string | undefined} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Me',
            // Outline at rest, filled when selected.
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={size} color={color as string | undefined} />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
