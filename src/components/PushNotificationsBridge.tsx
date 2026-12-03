import { router } from "expo-router";
import { useEffect, useState } from "react";

import { alertNotificationContent, bestMatchingKeyword, fetchAlerts } from "../lib/listing-alerts";
import {
  Notifications,
  configureNotifications,
  enablePushNotifications,
  listingIdFromNotification,
  onPushStatusChange,
  showLocalAlert,
  type PushStatus,
} from "../lib/push-notifications";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";

configureNotifications();

type NewListing = {
  id: string;
  user_id: string;
  name: string;
  price_cents: number;
  status: string;
  published_at: string | null;
};

/**
 * Keeps this phone registered for the signed-in person's item alerts, shows
 * alerts from Selli itself when push isn't available (Expo Go, simulators),
 * and opens the listing when someone taps an alert. Renders nothing.
 */
export default function PushNotificationsBridge() {
  const { isLoading, user } = useAuth();
  const [pendingListingId, setPendingListingId] = useState<string | null>(null);
  const [status, setStatus] = useState<PushStatus | null>(null);

  useEffect(() => onPushStatusChange(setStatus), []);

  // Refresh the token for whoever is signed in, without asking for permission.
  // A token moves with the account, so switching accounts re-points it.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    enablePushNotifications(supabase, { ask: false }).catch((error) => {
      console.warn("Unable to register for notifications:", error);
    });
  }, [userId]);

  // Without push, watch for new listings while Selli is open and alert locally.
  useEffect(() => {
    if (!userId || status !== "inApp") return;
    const channel = supabase
      .channel(`listing-alerts:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "listings" }, (payload) => {
        const listing = payload.new as NewListing;
        if (listing.user_id === userId || !listing.published_at || listing.status !== "available") return;
        // Fetch fresh so alerts added or removed a moment ago count.
        fetchAlerts(supabase)
          .then((alerts) => {
            const keyword = bestMatchingKeyword(listing.name, alerts.map((a) => a.keyword));
            if (!keyword) return;
            return showLocalAlert(
              alertNotificationContent({ id: listing.id, name: listing.name, priceCents: listing.price_cents }, keyword),
            );
          })
          .catch((error) => console.warn("Unable to show item alert:", error));
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [status, userId]);

  // Collect taps: the one that launched Selli, then any while it's running.
  useEffect(() => {
    if (!Notifications) return;
    const open = (data: unknown) => {
      const listingId = listingIdFromNotification(data);
      if (listingId) setPendingListingId(listingId);
    };
    const launch = Notifications.getLastNotificationResponse();
    if (launch) {
      open(launch.notification.request.content.data);
      Notifications.clearLastNotificationResponse();
    }
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      open(response.notification.request.content.data);
      Notifications?.clearLastNotificationResponse();
    });
    return () => subscription.remove();
  }, []);

  // Open the listing once auth is ready. The timeout lets the start screen's
  // redirect to the tabs finish first, so the listing lands on top of Browse.
  useEffect(() => {
    if (!pendingListingId || isLoading) return;
    const timer = setTimeout(() => {
      router.push({ pathname: "/item-detail", params: { id: pendingListingId } });
      setPendingListingId(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [isLoading, pendingListingId]);

  return null;
}
