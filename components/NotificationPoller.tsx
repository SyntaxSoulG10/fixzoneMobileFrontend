import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '../context/auth_context';
import { notificationService } from '../services/notificationService';
import { isSessionExpired } from '../services/apiError';
import Toast from 'react-native-toast-message';
import { Vibration } from 'react-native';
import { router } from 'expo-router';
import { initNotificationPopupSetting, getNotificationPopupEnabledSync } from '../utils/notification_settings';
import { usePolling } from '../utils/usePolling';
import { logger } from '../utils/logger';

const NOTIFICATION_POLL_INTERVAL_MS = 15_000;

let triggerCheck: (() => void) | null = null;

// Module-level persistent set to prevent duplicate toasts across screen remounts
const globalShownNotificationIds = new Set<string>();

export const checkNotificationsNow = () => {
  if (triggerCheck) {
    triggerCheck();
  }
};

export default function NotificationPoller() {
  const { isAuthenticated, user } = useAuth();
  const isInitialFetch = useRef(true);
  const userId = user?.userId;
  const isActive = isAuthenticated && !!userId;

  useEffect(() => {
    initNotificationPopupSetting();
  }, []);

  const poll = useCallback(async () => {
    try {
      const notifications = await notificationService.getNotifications({ skipCache: true });

      // Find unread notifications
      const unread = notifications.filter(n => !n.isRead);

      if (isInitialFetch.current) {
        // On app launch, record all existing unread notification IDs so old notifications never pop up Toasts repeatedly
        unread.forEach(n => {
          globalShownNotificationIds.add(n.id);
        });
        isInitialFetch.current = false;
        return;
      }

      // Process unread notifications arriving in real-time or recently created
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
    } catch (error: any) {
      if (isSessionExpired(error)) {
        return;
      }
      logger.debug('Error polling notifications:', error);
    }
  }, []);

  // Initial check when a user signs in; reset when they sign out.
  useEffect(() => {
    if (!isActive) {
      isInitialFetch.current = true;
      return;
    }

    triggerCheck = poll;
    poll();

    return () => {
      triggerCheck = null;
    };
  }, [isActive, userId, poll]);

  usePolling(poll, NOTIFICATION_POLL_INTERVAL_MS, isActive);

  return null;
}
