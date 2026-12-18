import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BookingResponseDTO, BookingStatusHistoryDTO } from '../../services/bookingService';
import { VehicleResponse } from '../../services/vehicleService';
import { downloadInvoicePDF } from '../../services/pdfService';
import { formatTimeFromBackend, formatDisplayDateTime } from '../../utils/date_utils';

function formatDuration(mins?: number): string {
  if (!mins || mins <= 0) return '60 mins';
  if (mins < 60) return `${mins} mins`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (remMins === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr${hrs > 1 ? 's' : ''} ${remMins} mins`;
}

function getPackageBullets(booking: BookingResponseDTO): string[] {
  const desc = booking.packageDescription;

  if (!desc) {
    return [
      'Full System & Engine Inspection',
      'Professional Care & Oil Check',
      'Quality Guaranteed & Road Testing'
    ];
  }

  const items = desc
    .split(/[\n;•]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  return items.length > 0 ? items : [desc];
}

interface BookingSummaryModalProps {
  visible: boolean;
  booking: BookingResponseDTO | null;
  vehicle?: VehicleResponse;
  statusHistory: BookingStatusHistoryDTO[];
  isLoadingHistory: boolean;
  onClose: () => void;
  onPay: (booking: BookingResponseDTO) => void;
  onReschedule: (booking: BookingResponseDTO) => void;
  onCancel: (booking: BookingResponseDTO) => void;
}

export default function BookingSummaryModal({
  visible,
  booking,
  vehicle,
  statusHistory,
  isLoadingHistory,
  onClose,
  onPay,
  onReschedule,
  onCancel,
}: BookingSummaryModalProps) {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.summaryModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>Booking Summary</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>

          {booking && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalContent}>
                {/* Current Status Badge */}
                <View style={styles.summarySection}>
                  <Text style={styles.sectionLabel}>Current Status</Text>
                  <View style={styles.statusBadgeContainer}>
                    <Text style={styles.statusBadgeText}>{booking.status.replace(/_/g, ' ')}</Text>
                  </View>
                </View>

                {/* Center Info */}
                <View style={styles.summarySection}>
                  <Text style={styles.sectionLabel}>Service Center</Text>
                  <Text style={styles.sectionValue}>{booking.serviceCenterName}</Text>
                </View>

                {/* Vehicle Info */}
                <View style={styles.summarySection}>
                  <Text style={styles.sectionLabel}>Vehicle</Text>
                  <Text style={styles.sectionValue}>
                    {vehicle?.brand} {vehicle?.model}
                  </Text>
                  <Text style={styles.sectionSubValue}>
                    {vehicle?.plateNumber}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <View style={[styles.summarySection, { flex: 1 }]}>
                    <Text style={styles.sectionLabel}>Date</Text>
                    <Text style={styles.sectionValue}>{new Date(booking.bookingDate).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.summarySection, { flex: 1 }]}>
                    <Text style={styles.sectionLabel}>Time</Text>
                    <Text style={styles.sectionValue}>{formatTimeFromBackend(booking.bookingTime)}</Text>
                  </View>
                  <View style={[styles.summarySection, { flex: 1 }]}>
                    <Text style={styles.sectionLabel}>Est. Duration</Text>
                    <Text style={styles.sectionValue}>
                      {formatDuration(booking.estimatedDurationMins || (booking as any).durationMins)}
                    </Text>
                  </View>
                </View>

                <View style={styles.summarySection}>
                  <Text style={styles.sectionLabel}>Package Details</Text>
                  <Text style={[styles.sectionValue, { marginBottom: 8 }]}>{booking.packageName}</Text>
                  <View style={styles.bulletListContainer}>
                    {getPackageBullets(booking).map((bullet, idx) => (
                      <View key={idx} style={styles.bulletItemRow}>
                        <Text style={styles.bulletDot}>•</Text>
                        <Text style={styles.bulletText}>{bullet}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Payment Breakdown (Conditional for Cancelled Bookings) */}
                {booking.status === 'CANCELLED' ? (
                  <View style={[styles.summarySection, { backgroundColor: '#FEF2F2', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#FCA5A5', marginTop: 8 }]}>
                    <Text style={[styles.sectionLabel, { marginBottom: 10, color: '#991B1B', fontWeight: '700', fontSize: 13 }]}>Cancellation Price Breakdown</Text>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '500' }}>Total Package Price</Text>
                      <Text style={{ fontSize: 13, color: '#0F172A', fontWeight: '700' }}>
                        LKR {(booking.estimatedCost || 0).toLocaleString()}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '600' }}>Advance Paid</Text>
                      <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '800' }}>
                        LKR {(booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)).toLocaleString()}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 13, color: '#DC2626', fontWeight: '600' }}>Penalty Applied</Text>
                      <Text style={{ fontSize: 13, color: '#DC2626', fontWeight: '800' }}>
                        - LKR {(booking.cancellationPenalty || 0).toLocaleString()}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#FCA5A5' }}>
                      <Text style={{ fontSize: 13, color: '#059669', fontWeight: '700' }}>Refunded Amount</Text>
                      <Text style={{ fontSize: 14, color: '#059669', fontWeight: '900' }}>
                        LKR {Math.max(0, (booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)) - (booking.cancellationPenalty || 0)).toLocaleString()}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={[styles.summarySection, { backgroundColor: '#F8FAFC', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 8 }]}>
                    <Text style={[styles.sectionLabel, { marginBottom: 10, color: '#0F172A', fontWeight: '700', fontSize: 13 }]}>Payment Breakdown</Text>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '500' }}>Total Package Price (100%)</Text>
                      <Text style={{ fontSize: 13, color: '#0F172A', fontWeight: '700' }}>
                        LKR {(booking.estimatedCost || 0).toLocaleString()}
                      </Text>
                    </View>

                    {booking.status === 'EXPIRED' ? (
                      <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#EF4444', fontWeight: '600' }}>Required Advance Fee (40%)</Text>
                          <Text style={{ fontSize: 13, color: '#EF4444', fontWeight: '800' }}>
                            LKR {(booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)).toLocaleString()} (Unpaid)
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                          <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>Payment Status</Text>
                          <Text style={{ fontSize: 13, color: '#EF4444', fontWeight: '800' }}>Expired (0% Paid)</Text>
                        </View>
                      </>
                    ) : booking.status === 'PENDING_PAYMENT' ? (
                      <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#E84E0F', fontWeight: '600' }}>Required Advance Fee (40%)</Text>
                          <Text style={{ fontSize: 13, color: '#E84E0F', fontWeight: '800' }}>
                            LKR {(booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)).toLocaleString()} (Pending)
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                          <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>Balance Due at Center (60%)</Text>
                          <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '800' }}>
                            LKR {(((booking.estimatedCost || 0) - (booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)))).toLocaleString()}
                          </Text>
                        </View>
                      </>
                    ) : (
                      <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '600' }}>Initial Advance Paid (40%)</Text>
                          <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '800' }}>
                            LKR {(booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)).toLocaleString()}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                          <Text style={{ fontSize: 13, color: '#E84E0F', fontWeight: '600' }}>Balance Due at Center (60%)</Text>
                          <Text style={{ fontSize: 13, color: '#E84E0F', fontWeight: '800' }}>
                            LKR {(((booking.estimatedCost || 0) - (booking.bookingFee || ((booking.estimatedCost || 0) * 0.40)))).toLocaleString()}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                )}

                <View style={styles.summarySection}>
                  <Text style={styles.sectionLabel}>Status History & Timeline</Text>
                  {isLoadingHistory ? (
                    <ActivityIndicator size="small" color="#E84E0F" style={{ marginTop: 12, alignSelf: 'flex-start' }} />
                  ) : (
                    <View style={styles.timelineContainer}>
                      {statusHistory.map((item, index) => {
                        const formattedTime = formatDisplayDateTime(item.changedAt);
                        const isLast = index === statusHistory.length - 1;

                        let iconName = "checkmark";
                        let iconColor = "#10B981";

                        if (item.statusDisplay?.includes('Rescheduled') || item.changedBy === 'CUSTOMER_RESCHEDULE') {
                          iconName = "calendar";
                          iconColor = "#8B5CF6";
                        } else if (item.status === 'PENDING_PAYMENT' || item.statusDisplay === 'Booking Created') {
                          iconName = "document-text";
                          iconColor = "#3B82F6";
                        } else if (item.status === 'CONFIRMED') {
                          iconName = "checkmark-circle";
                          iconColor = "#F97316";
                        } else if (item.status === 'IN_PROGRESS') {
                          iconName = "construct";
                          iconColor = "#2563EB";
                        } else if (item.status === 'COMPLETED') {
                          iconName = "checkmark-done-circle";
                          iconColor = "#10B981";
                        } else if (item.status === 'CANCELLED') {
                          iconName = "close-circle";
                          iconColor = "#EF4444";
                        }

                        return (
                          <View key={item.id || index} style={styles.timelineItem}>
                            <View style={styles.timelineLeftColumn}>
                              <View style={[styles.timelineDot, { backgroundColor: isLast ? iconColor : '#CBD5E1' }]}>
                                <Ionicons name={iconName as any} size={10} color="#FFF" />
                              </View>
                              {!isLast && <View style={styles.timelineLine} />}
                            </View>

                            <View style={styles.timelineRightColumn}>
                              <Text style={[styles.timelineStatusTitle, isLast && { color: '#0F172A', fontWeight: '800' }]}>
                                {item.statusDisplay}
                              </Text>
                              <Text style={styles.timelineTimeText}>{formattedTime}</Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>

                <View style={styles.modalActions}>
                  {booking.status === 'COMPLETED' && (
                    <TouchableOpacity
                      style={styles.fullInvoiceBtn}
                      onPress={() => {
                        onClose();
                        downloadInvoicePDF(booking);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="download-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                      <Text style={styles.fullInvoiceBtnText}>Download Invoice (PDF)</Text>
                    </TouchableOpacity>
                  )}

                  {booking.status === 'PENDING_PAYMENT' && (
                    <TouchableOpacity
                      style={[styles.fullInvoiceBtn, { backgroundColor: '#E84E0F', marginBottom: 0 }]}
                      onPress={() => onPay(booking)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="card-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                      <Text style={styles.fullInvoiceBtnText}>Pay</Text>
                    </TouchableOpacity>
                  )}

                  {(booking.status === 'CONFIRMED' || booking.status === 'PENDING') && (
                    <View style={styles.modalSecondaryActions}>
                      <TouchableOpacity
                        style={[styles.summaryCancelBtn, { borderColor: '#E84E0F' }]}
                        onPress={() => {
                          onClose();
                          onReschedule(booking);
                        }}
                      >
                        <Text style={[styles.summaryCancelBtnText, { color: '#E84E0F' }]}>Reschedule</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.summaryCancelBtn, { borderColor: '#EF4444' }]}
                        onPress={() => onCancel(booking)}
                      >
                        <Text style={[styles.summaryCancelBtnText, { color: '#EF4444' }]}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  summaryModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalHeaderTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  modalContent: {
    paddingBottom: 20,
  },
  summarySection: {
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sectionValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  sectionSubValue: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  modalActions: {
    marginTop: 10,
  },
  fullInvoiceBtn: {
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  fullInvoiceBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginRight: 8,
  },
  modalSecondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#EF4444',
  },
  summaryCancelBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  timelineContainer: {
    marginTop: 10,
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  timelineLeftColumn: {
    alignItems: 'center',
    marginRight: 12,
    width: 18,
  },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    height: 22,
    backgroundColor: '#E2E8F0',
    marginTop: 2,
  },
  timelineRightColumn: {
    flex: 1,
    paddingTop: 0,
  },
  timelineStatusTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  timelineTimeText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
    fontWeight: '500',
  },
  statusBadgeContainer: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E84E0F',
  },
  bulletListContainer: {
    marginTop: 4,
    paddingLeft: 2,
  },
  bulletItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletDot: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E84E0F',
    marginRight: 8,
    lineHeight: 20,
  },
  bulletText: {
    fontSize: 13,
    color: '#475569',
    flex: 1,
    lineHeight: 20,
    fontWeight: '500',
  },
});
