import { useEffect, useRef } from 'react';
import Toast from 'react-native-toast-message';
import { Vibration } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../context/auth_context';
import { initNotificationPopupSetting, getNotificationPopupEnabledSync } from '../utils/notification_settings';
import { useInboxNotifications, refreshNotifications } from '../hooks/useNotificationQueries';

const NOTIFICATION_POLL_INTERVAL_MS = 15_000;

// Module-level persistent set to prevent duplicate toasts across screen remounts
const globalShownNotificationIds = new Set<string>();

/** Fetch notifications immediately (e.g. after an action that creates one). */
export const checkNotificationsNow = () => {
  refreshNotifications();
};

/**
 * Keeps the shared inbox query refreshed and shows a toast for each new unread
 * notification. Renders nothing.
 */
export default function NotificationPoller() {
  const { isAuthenticated, user } = useAuth();
  const isInitialFetch = useRef(true);
  const { data: inbox } = useInboxNotifications({ refetchInterval: NOTIFICATION_POLL_INTERVAL_MS });

  useEffect(() => {
    initNotificationPopupSetting();
  }, []);

  // Reset when the user signs out so the next sign-in doesn't toast old items.
  useEffect(() => {
    if (!isAuthenticated || !user?.userId) {
      isInitialFetch.current = true;
    }
  }, [isAuthenticated, user?.userId]);

  useEffect(() => {
    if (!inbox) return;
    const unread = inbox.filter(n => !n.isRead);

    if (isInitialFetch.current) {
      // On app launch, record all existing unread notification IDs so old notifications never pop up Toasts repeatedly
      unread.forEach(n => globalShownNotificationIds.add(n.id));
      isInitialFetch.current = false;
      return;
    }

    unread.forEach(n => {
      if (globalShownNotificationIds.has(n.id)) return;

      // Always record ID to prevent duplicate handling across polls
      globalShownNotificationIds.add(n.id);

      // Check if user has enabled banner pop-up notifications
      if (!getNotificationPopupEnabledSync()) {
        return; // Skip Toast and Vibration, but notification remains saved and in inbox
      }

      try {
        Vibration.vibrate();
      } catch {
        // Ignore vibration error
      }

      const rawType = (n.type || '').toLowerCase();
      const toastType = ['success', 'error', 'warning', 'info'].includes(rawType) ? rawType : 'info';

      Toast.show({
        type: toastType,
        text1: n.title,
        text2: n.message,
        position: 'top',
        visibilityTime: 6000,
        onPress: () => {
          Toast.hide();
          const target = n.targetUrl === '/bookings' ? '/(tabs)/history' : (n.targetUrl || '/notifications');
          router.push(target as any);
        }
      });
    });
  }, [inbox]);

  return null;
}
