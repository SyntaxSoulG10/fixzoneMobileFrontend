import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SectionList,
  RefreshControl,
} from 'react-native';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { NotificationDTO } from '../services/notificationService';
import {
  parseNotificationDate,
  useInboxNotifications,
  useArchivedNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useArchiveNotification,
  useRestoreNotification,
  useDeleteNotification,
} from '../hooks/useNotificationQueries';
import { logger } from '../utils/logger';
import { SkeletonList } from '../components/ui/Skeleton';
import SwipeableCard from '../components/notifications/SwipeableCard';


export default function NotificationsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'inbox' | 'archived'>('inbox');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const inboxQuery = useInboxNotifications();
  const archivedQuery = useArchivedNotifications();
  const inboxNotifs = inboxQuery.data ?? [];
  const archivedNotifs = archivedQuery.data ?? [];
  const isLoading = activeTab === 'inbox' ? inboxQuery.isLoading : archivedQuery.isLoading;

  const markAllAsReadMutation = useMarkAllNotificationsRead();
  const markAsReadMutation = useMarkNotificationRead();
  const archiveMutation = useArchiveNotification();
  const restoreMutation = useRestoreNotification();
  const deleteMutation = useDeleteNotification();

  const { refetch: refetchInbox } = inboxQuery;
  const { refetch: refetchArchived } = archivedQuery;
  useFocusEffect(
    React.useCallback(() => {
      setExpandedIds([]);
      refetchInbox();
      refetchArchived();
    }, [refetchInbox, refetchArchived])
  );

  // Collapse expanded cards when switching tabs.
  React.useEffect(() => {
    setExpandedIds([]);
  }, [activeTab]);

  const { refreshing, onRefresh } = usePullToRefresh(
    React.useCallback(() => Promise.all([refetchInbox(), refetchArchived()]), [refetchInbox, refetchArchived])
  );

  const parseDate = parseNotificationDate;

  const getIcon = (notif: NotificationDTO) => {
    const title = (notif.title || '').toLowerCase();
    const type = (notif.type || '').toLowerCase();

    if (title.includes('service started') || title.includes('in progress') || title.includes('work started')) {
      return { name: 'build', color: '#3B82F6', bg: '#EFF6FF' };
    }
    if (title.includes('service completed') || title.includes('completed')) {
      return { name: 'checkmark-circle', color: '#10B981', bg: '#ECFDF5' };
    }
    if (title.includes('payment') || title.includes('paid')) {
      return { name: 'card', color: '#F97316', bg: '#FFF7ED' };
    }
    if (title.includes('booking') || title.includes('rescheduled') || type === 'booking') {
      return { name: 'calendar', color: '#6366F1', bg: '#EEF2FF' };
    }
    if (type === 'alert' || title.includes('cancel') || title.includes('warning')) {
      return { name: 'alert-circle', color: '#EF4444', bg: '#FEF2F2' };
    }
    return { name: 'notifications', color: '#6366F1', bg: '#EEF2FF' };
  };

  const markAllAsRead = () => {
    markAllAsReadMutation.mutate(undefined, {
      onError: e => logger.error('Failed to mark all as read', e),
    });
  };

  const markAsRead = (id: string) => {
    const notif = inboxNotifs.find(n => n.id === id);
    if (!notif || notif.isRead) return;
    markAsReadMutation.mutate(id, {
      onError: e => logger.error('Failed to mark as read', e),
    });
  };

  const showSyncError = () => {
    Toast.show({
      type: 'error',
      text1: 'Something went wrong',
      text2: 'Could not update the notification. Please try again.',
      position: 'bottom',
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
    if (activeTab === 'inbox') {
      markAsRead(id);
    }
  };

  const handleArchive = (id: string) => {
    const target = inboxNotifs.find(n => n.id === id);
    if (!target) return;

    // Optimistic update; rolled back if the request fails
    archiveMutation.mutate(id, {
      onError: e => {
        logger.error('Failed to sync archive with backend:', e);
        showSyncError();
      },
    });

    Toast.show({
      type: 'success',
      text1: 'Archived',
      text2: 'Notification moved to Archive tab.',
      position: 'bottom',
      visibilityTime: 2000,
    });
  };

  const handleRestore = (id: string) => {
    const target = archivedNotifs.find(n => n.id === id);
    if (!target) return;

    // Optimistic update; rolled back if the request fails
    restoreMutation.mutate(id, {
      onError: e => {
        logger.error('Failed to sync restore with backend:', e);
        showSyncError();
      },
    });

    Toast.show({
      type: 'info',
      text1: 'Restored',
      text2: 'Notification restored to Inbox.',
      position: 'bottom',
      visibilityTime: 2000,
    });
  };

  const handleDelete = (id: string) => {
    // Optimistic update; rolled back if the request fails
    deleteMutation.mutate(id, {
      onError: e => {
        logger.error('Failed to sync notification deletion with backend:', e);
        showSyncError();
      },
    });

    Toast.show({
      type: 'info',
      text1: 'Deleted',
      text2: 'Notification permanently removed.',
      position: 'bottom',
      visibilityTime: 2000,
    });
  };

  const currentList = activeTab === 'inbox' ? inboxNotifs : archivedNotifs;

  const isToday = (dateStr: string) => {
    const timestamp = parseDate(dateStr);
    if (!timestamp) return false;
    const d = new Date(timestamp);
    const today = new Date();
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  };

  const todayNotifs = currentList.filter(n => isToday(n.createdAt));
  const earlierNotifs = currentList.filter(n => !isToday(n.createdAt));
  const sections = isLoading
    ? []
    : [
        { title: 'TODAY', data: todayNotifs },
        { title: 'EARLIER', data: earlierNotifs },
      ].filter(section => section.data.length > 0);

  const formatNotifTime = (dateStr: string) => {
    const timestamp = parseDate(dateStr);
    if (!timestamp) return '';
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        {activeTab === 'inbox' ? (
          <TouchableOpacity style={styles.markReadButton} onPress={markAllAsRead} accessibilityRole="button" accessibilityLabel="Mark all as read">
            <Ionicons name="checkmark-done" size={24} color="#E84E0F" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      {/* Segmented Tab Controls */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'inbox' && styles.tabButtonActive]}
          onPress={() => setActiveTab('inbox')}
        >
          <Ionicons 
            name="mail-unread-outline" 
            size={18} 
            color={activeTab === 'inbox' ? '#E84E0F' : '#64748B'} 
          />
          <Text style={[styles.tabText, activeTab === 'inbox' && styles.tabTextActive]}>
            Inbox ({inboxNotifs.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'archived' && styles.tabButtonActive]}
          onPress={() => setActiveTab('archived')}
        >
          <Ionicons 
            name="archive-outline" 
            size={18} 
            color={activeTab === 'archived' ? '#E84E0F' : '#64748B'} 
          />
          <Text style={[styles.tabText, activeTab === 'archived' && styles.tabTextActive]}>
            Archived ({archivedNotifs.length})
          </Text>
        </TouchableOpacity>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(notif, index) => `${notif.id}-${index}`}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E84E0F']} tintColor="#E84E0F" />
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeader}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item: notif }) => (
          <SwipeableCard
            notif={notif}
            isExpanded={expandedIds.includes(notif.id)}
            isArchivedTab={activeTab === 'archived'}
            onToggleExpand={() => toggleExpand(notif.id)}
            onMarkAsRead={() => markAsRead(notif.id)}
            onArchiveOrRestore={activeTab === 'inbox' ? handleArchive : handleRestore}
            onDelete={handleDelete}
            getIcon={getIcon}
            formatNotifTime={formatNotifTime}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <SkeletonList count={5} />
          ) : (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons 
                    name={activeTab === 'inbox' ? "notifications-off-outline" : "archive-outline"} 
                    size={36} 
                    color="#94A3B8" 
                  />
                </View>
                <Text style={styles.emptyTitle}>
                  {activeTab === 'inbox' ? "All caught up!" : "No Archived Notifications"}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {activeTab === 'inbox' 
                    ? "You don't have any active notifications right now."
                    : "Swipe right on any inbox notification to move it to archive."}
                </Text>
              </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  markReadButton: {
    padding: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#E84E0F',
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionContainer: {
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 8,
    marginBottom: 8,
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    paddingHorizontal: 40,
    fontWeight: '500',
  },
});
