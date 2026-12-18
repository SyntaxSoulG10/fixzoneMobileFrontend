import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type SortDirection = 'asc' | 'desc';

export interface PackageSort {
  distance: boolean;
  price: boolean;
  direction: SortDirection;
}

export const DEFAULT_PACKAGE_SORT: PackageSort = { distance: true, price: false, direction: 'asc' };

interface PackageSortModalProps {
  visible: boolean;
  value: PackageSort;
  onApply: (sort: PackageSort) => void;
  onClose: () => void;
}

/** Sort options for package lists. Edits stay local until "Apply". */
export default function PackageSortModal({ visible, value, onApply, onClose }: PackageSortModalProps) {
  const [distance, setDistance] = useState(value.distance);
  const [price, setPrice] = useState(value.price);
  const [direction, setDirection] = useState<SortDirection>(value.direction);

  // Start from the applied values each time the modal opens
  useEffect(() => {
    if (!visible) return;
    setDistance(value.distance);
    setPrice(value.price);
    setDirection(value.direction);
  }, [visible, value.distance, value.price, value.direction]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPressOut={onClose}
      >
        <TouchableWithoutFeedback>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="funnel-outline" size={20} color="#E84E0F" style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Sort & Filter Options</Text>
              </View>
              <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Sort By Section */}
              <Text style={styles.sectionHeaderLabel}>Sort By</Text>

              {/* Distance */}
              <TouchableOpacity
                style={styles.checkboxOption}
                onPress={() => {
                  if (distance && !price) return;
                  setDistance(!distance);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={distance ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={distance ? '#E84E0F' : '#94A3B8'}
                />
                <Text style={[styles.checkboxLabel, distance && styles.checkboxLabelActive]}>
                  Distance
                </Text>
              </TouchableOpacity>

              {/* Price */}
              <TouchableOpacity
                style={styles.checkboxOption}
                onPress={() => {
                  if (price && !distance) return;
                  setPrice(!price);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={price ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={price ? '#E84E0F' : '#94A3B8'}
                />
                <Text style={[styles.checkboxLabel, price && styles.checkboxLabelActive]}>
                  Price
                </Text>
              </TouchableOpacity>

              {/* Ascending */}
              <TouchableOpacity
                style={styles.checkboxOption}
                onPress={() => setDirection('asc')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={direction === 'asc' ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={direction === 'asc' ? '#E84E0F' : '#94A3B8'}
                />
                <Text style={[styles.checkboxLabel, direction === 'asc' && styles.checkboxLabelActive]}>
                  Ascending
                </Text>
              </TouchableOpacity>

              {/* Descending */}
              <TouchableOpacity
                style={styles.checkboxOption}
                onPress={() => setDirection('desc')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={direction === 'desc' ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={direction === 'desc' ? '#E84E0F' : '#94A3B8'}
                />
                <Text style={[styles.checkboxLabel, direction === 'desc' && styles.checkboxLabelActive]}>
                  Descending
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {/* Modal Footer Actions */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalResetBtn}
                onPress={() => {
                  setDistance(DEFAULT_PACKAGE_SORT.distance);
                  setPrice(DEFAULT_PACKAGE_SORT.price);
                  setDirection(DEFAULT_PACKAGE_SORT.direction);
                }}
              >
                <Text style={styles.modalResetBtnText}>Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalApplyBtn}
                onPress={() => {
                  onApply({ distance, price, direction });
                  onClose();
                }}
              >
                <Text style={styles.modalApplyBtnText}>Apply Sorting</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sectionHeaderLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  checkboxOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  checkboxLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#334155',
    marginLeft: 12,
  },
  checkboxLabelActive: {
    color: '#E84E0F',
    fontWeight: '700',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  modalResetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalResetBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  modalApplyBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#E84E0F',
    alignItems: 'center',
  },
  modalApplyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
