import React, { useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NotificationDTO } from '../../services/notificationService';

const SCREEN_WIDTH = Dimensions.get('window').width;

export interface SwipeableCardProps {
  notif: NotificationDTO;
  isExpanded: boolean;
  isArchivedTab: boolean;
  onToggleExpand: () => void;
  onMarkAsRead: () => void;
  onArchiveOrRestore: (id: string) => void;
  onDelete: (id: string) => void;
  getIcon: (notif: NotificationDTO) => { name: string; color: string; bg: string };
  formatNotifTime: (dateStr: string) => string;
}

const SwipeableCard: React.FC<SwipeableCardProps> = ({
  notif,
  isExpanded,
  isArchivedTab,
  onToggleExpand,
  onMarkAsRead,
  onArchiveOrRestore,
  onDelete,
  getIcon,
  formatNotifTime
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const iconData = getIcon(notif);
  const isRead = notif.isRead;
  const displayTime = formatNotifTime(notif.createdAt);
  const isLongMessage = (notif.message || '').length > 50;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 20;
      },
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 100) {
          // Swiped Right -> Archive or Restore
          Animated.timing(translateX, {
            toValue: SCREEN_WIDTH,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            onArchiveOrRestore(notif.id);
          });
        } else if (gestureState.dx < -100) {
          // Swiped Left -> Delete
          Animated.timing(translateX, {
            toValue: -SCREEN_WIDTH,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            onDelete(notif.id);
          });
        } else {
          // Spring back
          Animated.spring(translateX, {
            toValue: 0,
            bounciness: 10,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  return (
    <View style={styles.swipeContainer}>
      {/* Background Actions */}
      <View style={styles.actionBackground}>
        {/* Left Background (Gray -> Archive / Restore) */}
        <View style={styles.leftAction}>
          <Ionicons name={isArchivedTab ? "refresh-outline" : "archive-outline"} size={20} color="#FFFFFF" />
          <Text style={styles.actionText}>{isArchivedTab ? "Restore" : "Archive"}</Text>
        </View>

        {/* Right Background (Gray -> Delete) */}
        <View style={styles.rightAction}>
          <Text style={styles.actionText}>Delete</Text>
          <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
        </View>
      </View>

      {/* Foreground Card */}
      <Animated.View
        style={[
          styles.notifCard,
          { transform: [{ translateX }] }
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => (isLongMessage ? onToggleExpand() : onMarkAsRead())}
        >
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconContainer, { backgroundColor: iconData.bg }]}>
              <Ionicons name={iconData.name as any} size={20} color={iconData.color} />
            </View>

            <View style={styles.notifContent}>
              <Text style={styles.notifTitle} numberOfLines={1}>
                {notif.title}
              </Text>

              <Text
                style={styles.notifMessage}
                numberOfLines={isExpanded ? undefined : 1}
              >
                {notif.message}
              </Text>

              <View style={styles.notifFooter}>
                {isLongMessage ? (
                  <Text style={styles.seeMoreText}>
                    {isExpanded ? 'See Less' : 'See More'}
                  </Text>
                ) : (
                  <View />
                )}
                <Text style={styles.notifTime}>{displayTime}</Text>
              </View>
            </View>

            {!isRead && !isArchivedTab && <View style={styles.unreadDot} />}
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};
export default SwipeableCard;

const styles = StyleSheet.create({
  swipeContainer: {
    marginBottom: 10,
    position: 'relative',
  },
  actionBackground: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  leftAction: {
    flex: 1,
    backgroundColor: '#64748B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    height: '100%',
    gap: 6,
  },
  rightAction: {
    flex: 1,
    backgroundColor: '#475569',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingRight: 16,
    height: '100%',
    gap: 6,
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1.5,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  notifContent: {
    flex: 1,
    paddingRight: 8,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 2,
  },
  notifMessage: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    fontWeight: '400',
  },
  notifFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  seeMoreText: {
    fontSize: 11,
    color: '#E84E0F',
    fontWeight: '700',
  },
  notifTime: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E84E0F',
    position: 'absolute',
    top: 2,
    right: 2,
  },
});
