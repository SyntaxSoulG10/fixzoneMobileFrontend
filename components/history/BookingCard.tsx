import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BookingResponseDTO } from '../../services/bookingService';
import { VehicleResponse } from '../../services/vehicleService';
import { downloadInvoicePDF } from '../../services/pdfService';

interface BookingCardProps {
  booking: BookingResponseDTO;
  vehicle?: VehicleResponse;
  onPress: (booking: BookingResponseDTO) => void;
  onPay: (booking: BookingResponseDTO) => void;
  onReschedule: (booking: BookingResponseDTO) => void;
  onCancel: (booking: BookingResponseDTO) => void;
}

function BookingCard({ booking, vehicle, onPress, onPay, onReschedule, onCancel }: BookingCardProps) {
  const isInProgress = booking.status === 'IN_PROGRESS';
  const isPending = booking.status === 'PENDING' || booking.status === 'CONFIRMED' || booking.status === 'PENDING_PAYMENT';
  const isCancelledOrExpired = booking.status === 'CANCELLED' || booking.status === 'EXPIRED';

  const dateObj = new Date(booking.bookingDate);
  const day = dateObj.getDate();
  const month = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();

  const isTodayBooking = (() => {
    if (!booking.bookingDate) return false;
    const parts = booking.bookingDate.split('-').map(Number);
    if (parts.length < 3) return false;
    const [y, m, d] = parts;
    const today = new Date();
    return today.getFullYear() === y && today.getMonth() === m - 1 && today.getDate() === d;
  })();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(booking)}
      activeOpacity={0.9}
    >
      <View style={styles.cardMainRow}>
        {/* Left Column: Date Badge with vertical divider */}
        <View style={styles.dateCol}>
          <Text style={styles.dateDay}>{day}</Text>
          <Text style={styles.dateMonth}>{month}</Text>
        </View>

        {/* Right Column: Details & Actions */}
        <View style={styles.cardRightCol}>
          {/* Package Name */}
          <Text style={styles.bookingTitle} numberOfLines={1}>
            {booking.packageName || 'Service'}
          </Text>

          {/* Status Badge directly below Package Name */}
          <View style={[
            styles.statusBadge,
            isInProgress ? styles.inProgressBadge :
              (isPending ? styles.pendingBadge :
                (isCancelledOrExpired ? styles.cancelledBadge : styles.completedBadge))
          ]}>
            <Text style={[
              styles.statusText,
              isInProgress ? styles.inProgressText :
                (isPending ? styles.pendingText :
                  (isCancelledOrExpired ? styles.cancelledText : styles.completedText))
            ]}>
              {(booking.status === 'CONFIRMED' ? 'READY FOR SERVICE' : booking.status.replace(/_/g, ' ')).toUpperCase()}
            </Text>
          </View>

          {/* Vehicle Info */}
          <View style={styles.vehicleRow}>
            <Ionicons name="car-sport-outline" size={15} color="#64748B" />
            <Text style={styles.vehicleText} numberOfLines={1}>
              {vehicle ? `${vehicle.brand} ${vehicle.model} • ${vehicle.plateNumber}` : 'Your Vehicle'}
            </Text>
          </View>

          {/* Arrival Notice Banner */}
          {booking.status === 'CONFIRMED' && isTodayBooking && (
            <View style={styles.arrivalNoticeBanner}>
              <Ionicons name="information-circle-outline" size={14} color="#E84E0F" />
              <Text style={styles.arrivalNoticeText}>
                Please arrive 10 mins before your appointment for your convenience.
              </Text>
            </View>
          )}

          {/* Actions Row */}
          {booking.status === 'PENDING_PAYMENT' && (
            <View style={styles.cardActionsRow}>
              <TouchableOpacity
                style={[styles.cardRescheduleBtn, { backgroundColor: '#E84E0F', borderColor: '#E84E0F' }]}
                onPress={(e) => {
                  e.stopPropagation();
                  onPay(booking);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="card-outline" size={15} color="#FFFFFF" />
                <Text style={[styles.cardRescheduleText, { color: '#FFFFFF', fontWeight: '700' }]}>Pay</Text>
              </TouchableOpacity>
            </View>
          )}

          {(booking.status === 'CONFIRMED' || booking.status === 'PENDING') && (
            <View style={styles.cardActionsRow}>
              <TouchableOpacity
                style={styles.cardRescheduleBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  onReschedule(booking);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="calendar-outline" size={15} color="#334155" />
                <Text style={styles.cardRescheduleText}>Reschedule</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cardCancelBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  onCancel(booking);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="close-circle-outline" size={15} color="#334155" />
                <Text style={styles.cardCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Completed Service Divider & Download Invoice Link */}
          {booking.status === 'COMPLETED' && (
            <View style={styles.completedInvoiceContainer}>
              <View style={styles.cardDivider} />
              <TouchableOpacity
                style={styles.invoiceLinkBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  downloadInvoicePDF(booking);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.invoiceLinkText}>Download Invoice</Text>
                <Ionicons name="document-text" size={16} color="#E84E0F" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default memo(BookingCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
  },
  dateCol: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 10,
    marginRight: 10,
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
    minWidth: 38,
    paddingTop: 2,
  },
  dateDay: {
    fontSize: 20,
    fontWeight: '900',
    color: '#E84E0F',
    lineHeight: 22,
  },
  dateMonth: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  cardRightCol: {
    flex: 1,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
    marginBottom: 4,
  },
  pendingBadge: {
    backgroundColor: '#FEE2E2',
  },
  completedBadge: {
    backgroundColor: '#D1FAE5',
  },
  inProgressBadge: {
    backgroundColor: '#DBEAFE',
  },
  cancelledBadge: {
    backgroundColor: '#F3F4F6',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pendingText: {
    color: '#EF4444',
  },
  inProgressText: {
    color: '#2563EB',
  },
  completedText: {
    color: '#10B981',
  },
  cancelledText: {
    color: '#6B7280',
  },
  bookingTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '600',
    marginLeft: 6,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  cardRescheduleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  cardRescheduleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  cardCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  cardCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  arrivalNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 4,
    gap: 6,
  },
  arrivalNoticeText: {
    fontSize: 12,
    color: '#C2410C',
    fontWeight: '700',
    flex: 1,
  },
  completedInvoiceContainer: {
    marginTop: 6,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: 8,
    marginBottom: 8,
  },
  invoiceLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    alignSelf: 'flex-end',
    gap: 6,
    paddingVertical: 2,
  },
  invoiceLinkText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#000000ff',
  },
});
