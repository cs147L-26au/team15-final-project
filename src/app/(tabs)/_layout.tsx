import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { FullScreenLoader } from '../../components/ui';
import { useAuth } from '../../providers/AuthProvider';

export default function TabsLayout() {
  const { isGuest, isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Loading Selli…" />;
  }

  if (!session && !isGuest) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#111111',
        tabBarInactiveTintColor: '#767676',
        tabBarStyle: {
          borderTopColor: '#E0E0E0',
          height: 84,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '400',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Browse',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid-outline" size={size} color={color as string | undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-items"
        options={{
          title: 'My Items',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bag-outline" size={size} color={color as string | undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={color as string | undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Me',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color as string | undefined} />
          ),
        }}
      />
    </Tabs>
  );
}
