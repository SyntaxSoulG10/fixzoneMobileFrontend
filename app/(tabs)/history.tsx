import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useBookings, useBookingDetail, useBookingStatusHistory } from '../../hooks/useBookingQueries';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { SkeletonList } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { BookingResponseDTO, BookingStatusHistoryDTO } from '../../services/bookingService';
import { useUserVehicles } from '../../hooks/useVehicleQueries';
import BookingCard from '../../components/history/BookingCard';
import BookingSummaryModal from '../../components/history/BookingSummaryModal';

import { checkNotificationsNow } from '../../components/NotificationPoller';
import { formatTimeFromBackend } from '../../utils/date_utils';

const SUMMARY_POLL_INTERVAL_MS = 10_000;



type FilterStatus = 'All' | 'Upcoming' | 'In Progress' | 'Completed' | 'Cancelled';

export default function HistoryScreen() {
  const router = useRouter();
  const { bookings, cancelBooking, isLoading, error: bookingsError, refreshBookings } = useBookings();
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('All');
  const [selectedBookingId, setSelectedBookingId] = useState<string | undefined>(undefined);
  const [isSummaryVisible, setIsSummaryVisible] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      refreshBookings();
    }, [refreshBookings])
  );

  const { refreshing: isRefreshing, onRefresh: handlePullToRefresh } = usePullToRefresh(refreshBookings);

  const { data: userVehicles = [] } = useUserVehicles();

  // Keep the open summary modal updated (status & history timeline polling).
  // Polls only while the modal is open; React Query pauses it in the background.
  const liveOptions = {
    enabled: isSummaryVisible,
    refetchInterval: isSummaryVisible ? SUMMARY_POLL_INTERVAL_MS : false,
  } as const;
  const bookingDetailQuery = useBookingDetail(selectedBookingId, liveOptions);
  const statusHistoryQuery = useBookingStatusHistory(selectedBookingId, liveOptions);

  const selectedBooking: BookingResponseDTO | null =
    bookingDetailQuery.data ?? bookings.find(b => b.bookingId === selectedBookingId) ?? null;
  const statusHistory: BookingStatusHistoryDTO[] = statusHistoryQuery.data ?? [];
  const isLoadingHistory = statusHistoryQuery.isLoading;

  const getFilterCount = (filter: FilterStatus) => {
    if (filter === 'All') return bookings.length;
    if (filter === 'Upcoming') {
      return bookings.filter(b => {
        const s = b.status.toUpperCase();
        return s === 'CONFIRMED' || s === 'PENDING' || s === 'PENDING_PAYMENT';
      }).length;
    }
    if (filter === 'Cancelled') {
      return bookings.filter(b => {
        const s = b.status.toUpperCase();
        return s === 'CANCELLED' || s === 'EXPIRED';
      }).length;
    }
    return bookings.filter(b => b.status.toUpperCase() === filter.toUpperCase()).length;
  };

  const filteredBookings = bookings.filter(booking => {
    if (activeFilter === 'All') return true;
    const status = booking.status.toUpperCase();
    if (activeFilter === 'Upcoming') {
      return status === 'CONFIRMED' || status === 'PENDING' || status === 'PENDING_PAYMENT';
    }
    if (activeFilter === 'In Progress') {
      return status === 'IN_PROGRESS';
    }
    if (activeFilter === 'Cancelled') {
      return status === 'CANCELLED' || status === 'EXPIRED';
    }
    return status === activeFilter.toUpperCase();
  }).sort((a, b) => {
    const dateA = new Date(`${a.bookingDate}T${a.bookingTime || '00:00:00'}`);
    const dateB = new Date(`${b.bookingDate}T${b.bookingTime || '00:00:00'}`);
    if (activeFilter === 'Upcoming') {
      return dateA.getTime() - dateB.getTime();
    }
    return dateB.getTime() - dateA.getTime();
  });

  const groupedBookings = filteredBookings.reduce((acc, booking) => {
    const date = new Date(booking.bookingDate);
    const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const year = date.getFullYear();
    const key = `${month} ${year}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(booking);
    return acc;
  }, {} as Record<string, BookingResponseDTO[]>);

  const getDaysRemaining = (booking: BookingResponseDTO) => {
    if (!booking.bookingDate) return 0;

    // Parse "YYYY-MM-DD" manually to ensure we create a Date in LOCAL time
    const [year, month, day] = booking.bookingDate.split('-').map(Number);
    const bookingDate = new Date(year, month - 1, day);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = bookingDate.getTime() - today.getTime();
    // Use floor to get the number of full days between now and the booking
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleReschedule = (booking: BookingResponseDTO) => {
    const daysRemaining = getDaysRemaining(booking);
    if (daysRemaining >= 3) {
      router.push({
        pathname: '/booking/reschedule',
        params: { bookingId: booking.bookingId }
      });
    } else {
      Alert.alert(
        'Cannot Reschedule',
        'Rescheduling is only allowed at least 3 days before the scheduled date.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleCancel = (booking: BookingResponseDTO) => {
    const daysRemaining = getDaysRemaining(booking);
    const baseFee = booking.bookingFee ?? booking.estimatedCost ?? 0;
    const penalty = daysRemaining < 3 ? baseFee * 0.05 : 0;
    const penaltyMsg = penalty > 0
      ? `\n\nNote: A 5% penalty (LKR ${penalty.toLocaleString()}) will be applied as the cancellation is within 3 days.`
      : '';

    Alert.alert(
      'Confirm Cancellation',
      `Are you sure you want to cancel this booking?${penaltyMsg}`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelBooking(booking.bookingId);
              setIsSummaryVisible(false);
              const msg = penalty > 0
                ? `Booking cancelled. A penalty of LKR ${penalty.toLocaleString()} has been applied.`
                : 'Booking cancelled successfully.';
              Alert.alert('Cancelled', msg, [
                {
                  text: 'OK',
                  onPress: () => {
                    checkNotificationsNow();
                  }
                }
              ]);
            } catch {
              Alert.alert('Error', 'Failed to cancel booking');
            }
          }
        }
      ]
    );
  };

  const handlePayPendingBooking = (booking: BookingResponseDTO) => {
    setIsSummaryVisible(false);
    const vehicleObj = userVehicles.find(v => v.id === booking.vehicleId);

    const dateStr = typeof booking.bookingDate === 'string'
      ? booking.bookingDate.split('T')[0]
      : new Date(booking.bookingDate).toISOString().split('T')[0];

    const timeStr = formatTimeFromBackend(booking.bookingTime);

    router.push({
      pathname: '/payment',
      params: {
        bookingId: booking.bookingId,
        id: booking.centerId,
        packageId: booking.packageId,
        date: dateStr,
        time: timeStr,
        vehicleId: booking.vehicleId,
        centerName: booking.serviceCenterName,
        packageName: booking.packageName,
        price: (booking.estimatedCost || 0).toString(),
        vehicleName: vehicleObj ? `${vehicleObj.brand} ${vehicleObj.model}` : 'Your Vehicle',
        vehiclePlate: vehicleObj?.plateNumber || ''
      }
    });
  };

  const openSummary = (booking: BookingResponseDTO) => {
    setSelectedBookingId(booking.bookingId);
    setIsSummaryVisible(true);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service History</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {(['All', 'Upcoming', 'In Progress', 'Completed', 'Cancelled'] as FilterStatus[]).map((filter) => {
            const isActive = activeFilter === filter;
            const count = getFilterCount(filter);
            const labelText = filter === 'All' ? 'All Services' : filter;

            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                activeOpacity={0.8}
                style={[
                  styles.filterTab,
                  isActive && styles.activeFilterTab
                ]}
              >
                <Text style={[
                  styles.filterTabText,
                  isActive && styles.activeFilterTabText
                ]}>
                  {labelText}
                </Text>
                <View style={[
                  styles.countBadge,
                  isActive && styles.activeCountBadge
                ]}>
                  <Text style={[
                    styles.countText,
                    isActive && styles.activeCountText
                  ]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handlePullToRefresh}
            colors={['#E84E0F']}
            tintColor="#E84E0F"
          />
        }
      >
        {Object.keys(groupedBookings).sort((a, b) => {
          const dateA = new Date(a);
          const dateB = new Date(b);
          if (activeFilter === 'Upcoming') {
            return dateA.getTime() - dateB.getTime();
          }
          return dateB.getTime() - dateA.getTime();
        }).map(monthYear => (
          <View key={monthYear} style={styles.monthSection}>
            <View style={styles.monthHeaderRow}>
              <Text style={styles.monthTitle}>{monthYear}</Text>
              <View style={styles.monthDivider} />
            </View>
            {groupedBookings[monthYear].map(booking => (
              <BookingCard
                key={booking.bookingId}
                booking={booking}
                vehicle={userVehicles.find(v => v.id === booking.vehicleId)}
                onPress={openSummary}
                onPay={handlePayPendingBooking}
                onReschedule={handleReschedule}
                onCancel={handleCancel}
              />
            ))}
          </View>
        ))}
        {isLoading && bookings.length === 0 && <SkeletonList count={4} />}
        {!isLoading && bookingsError && bookings.length === 0 && (
          <ErrorState message="We couldn’t load your bookings." onRetry={refreshBookings} />
        )}
        {!isLoading && !bookingsError && filteredBookings.length === 0 && (
          <EmptyState
            icon="time-outline"
            title={`No ${activeFilter.toLowerCase()} services`}
            message={activeFilter === 'All' ? 'Bookings you make will show up here.' : undefined}
            actionLabel={activeFilter === 'All' ? 'Book a service' : undefined}
            onAction={activeFilter === 'All' ? () => router.push('/(tabs)/book') : undefined}
          />
        )}
      </ScrollView>

      <BookingSummaryModal
        visible={isSummaryVisible}
        booking={selectedBooking}
        vehicle={selectedBooking ? userVehicles.find(v => v.id === selectedBooking.vehicleId) : undefined}
        statusHistory={statusHistory}
        isLoadingHistory={isLoadingHistory}
        onClose={() => setIsSummaryVisible(false)}
        onPay={handlePayPendingBooking}
        onReschedule={handleReschedule}
        onCancel={handleCancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterScrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 4,
    gap: 6,
  },
  activeFilterTab: {
    backgroundColor: '#E84E0F',
    borderColor: '#E84E0F',
    shadowColor: '#E84E0F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  activeFilterTabText: {
    color: '#FFFFFF',
  },
  countBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  activeCountText: {
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  monthSection: {
    marginTop: 20,
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  monthTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 0.5,
  },
  monthDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#111827',
    marginLeft: 15,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 8,
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 14,
    color: '#E84E0F',
    fontWeight: '800',
  },
  cardFooter: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#E84E0F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
    gap: 6,
  },
  cancelButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    flex: 0.6,
  },
  rebookButton: {
    flex: 1,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  invoiceIconBtn: {
    backgroundColor: '#F3F4F6',
    padding: 8,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalStatusBadge: {
    backgroundColor: '#F3F4F6',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  modalStatusText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 2,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  summaryPayBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#E84E0F',
  },
  summaryPayBtnText: {
    color: '#fff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  timelineDotActive: {
    backgroundColor: '#10B981',
  },
  timelineStatusTitleActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
});
  