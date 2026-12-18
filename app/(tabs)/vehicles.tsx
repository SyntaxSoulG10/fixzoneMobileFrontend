import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { Image } from 'expo-image';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useGlobalSearchParams } from 'expo-router';
import ScreenContainer from '../../components/ui/ScreenContainer';
import { COLORS } from '../../constants/colors';
import { useBookings, useCustomerBookings } from '../../hooks/useBookingQueries';
import { useUserVehicles, useDeleteVehicle } from '../../hooks/useVehicleQueries';
import { VehicleResponse } from '../../services/vehicleService';
import { getLastServiceDate, formatDisplayDate } from '../../utils/date_utils';
import { getVehicleIcon } from '../../utils/vehicle_utils';
import { logger } from '../../utils/logger';
import VehicleFormModal from '../../components/vehicles/VehicleFormModal';
import { showError } from '../../utils/feedback';
import { SkeletonList } from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';

export default function VehiclesScreen() {
  const router = useRouter();
  const { add, backOnSave } = useGlobalSearchParams<{ add?: string; backOnSave?: string }>();
  const { pendingBookings } = useBookings();
  const vehiclesQuery = useUserVehicles();
  const bookingsQuery = useCustomerBookings();
  const deleteVehicleMutation = useDeleteVehicle();
  const vehicles = useMemo(() => vehiclesQuery.data ?? [], [vehiclesQuery.data]);
  const isLoading = vehiclesQuery.isLoading;
  const { refetch: refetchVehicleList } = vehiclesQuery;
  const { refetch: refetchBookingList } = bookingsQuery;
  const { refreshing, onRefresh } = usePullToRefresh(
    useCallback(() => Promise.all([refetchVehicleList(), refetchBookingList()]), [refetchVehicleList, refetchBookingList])
  );
  const vehicleLastServiceMap = useMemo(() => {
    const serviceMap: Record<string, string> = {};
    vehicles.forEach(v => {
      serviceMap[v.id] = getLastServiceDate(v.id, bookingsQuery.data ?? [], v.lastServiceDate);
    });
    return serviceMap;
  }, [vehicles, bookingsQuery.data]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null);

  useEffect(() => {
    if (add === 'true') {
      openModal();
      // Clear the param so it doesn't reopen if they close and revisit
      router.setParams({ add: undefined });
    }
  }, [add]);

  // Refresh when the tab gains focus (no-op if the cached data is still fresh).
  const { refetch: refetchVehicles } = vehiclesQuery;
  useFocusEffect(
    useCallback(() => {
      refetchVehicles();
    }, [refetchVehicles])
  );

  useEffect(() => {
    if (vehiclesQuery.error) logger.error('Failed to fetch vehicles', vehiclesQuery.error);
  }, [vehiclesQuery.error]);


  const openModal = (vehicle?: VehicleResponse) => {
    if (vehicle && pendingBookings.some(b => b.vehicleId === vehicle.id)) {
      Alert.alert(
        'Cannot Edit',
        'You have a service to go for this vehicle. Please complete or cancel the service first.',
        [{ text: 'OK' }]
      );
      return;
    }
    setEditingVehicle(vehicle ?? null);
    setIsModalVisible(true);
  };

  const handleDelete = (id: string) => {
    const hasPending = pendingBookings.some(b => b.vehicleId === id);

    if (hasPending) {
      Alert.alert(
        'Cannot Delete',
        'You have a service to go for this vehicle. Please complete or cancel the service first.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Vehicle',
      'Are you sure you want to remove this vehicle?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteVehicleMutation.mutateAsync(id);
            } catch (e: any) {
              showError('Couldn’t delete vehicle', e.message || undefined);
            }
          }
        }
      ]
    );
  };

  return (
    <ScreenContainer scrollable={false} style={{ flex: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerSide}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Vehicles</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E84E0F']} tintColor="#E84E0F" />
        }
      >
        {isLoading && vehicles.length === 0 ? (
          <SkeletonList count={3} />
        ) : vehiclesQuery.error && vehicles.length === 0 ? (
          <ErrorState message="We couldn’t load your vehicles." onRetry={() => vehiclesQuery.refetch()} />
        ) : vehicles.length === 0 ? (
          <View style={{ alignItems: 'center', width: '100%', paddingVertical: 16 }}>
            <TouchableOpacity
              onPress={() => openModal()}
              style={{
                width: 256,
                height: 210,
                backgroundColor: 'rgba(255, 237, 213, 0.5)',
                borderRadius: 24,
                borderWidth: 2,
                borderColor: '#FDBA74',
                borderStyle: 'dashed',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16
              }}
            >
              <View style={{
                width: 64,
                height: 64,
                backgroundColor: '#FFEDD5',
                borderRadius: 32,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
                shadowColor: '#FED7AA',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 1,
                elevation: 1
              }}>
                <Ionicons name="add" size={32} color="#E84E0F" />
              </View>
              <Text style={{ color: '#7C2D12', fontWeight: 'bold', fontSize: 16, marginBottom: 4 }}>Add New Vehicle</Text>
              <Text style={{ color: 'rgba(234, 88, 12, 0.8)', fontSize: 12, textAlign: 'center', fontWeight: '500', lineHeight: 18, paddingHorizontal: 8 }}>
                Add your vehicle here for smooth bookings
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          vehicles.map((vehicle) => (
            <View key={vehicle.id} style={styles.vehicleCard}>
              <View style={styles.cardMain}>
                {vehicle.imageUrl ? (
                  <Image source={{ uri: vehicle.imageUrl }} style={styles.vehicleImage} />
                ) : (
                  <View style={[styles.vehicleImage, styles.vectorPlaceholder]}>
                    <Ionicons name={getVehicleIcon(vehicle.vehicleType)} size={40} color="#F97316" />
                  </View>
                )}
                <View style={styles.vehicleInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.vehicleName} numberOfLines={1}>{vehicle.brand} {vehicle.model}</Text>
                  </View>
                  <Text style={styles.vehiclePlate}>{vehicle.plateNumber}</Text>

                  <View style={styles.serviceInfoRow}>
                    <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                    <Text style={styles.lastServiceText}>Last: {formatDisplayDate(vehicleLastServiceMap[vehicle.id] || vehicle.lastServiceDate) || 'N/A'}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <TouchableOpacity
                  style={styles.detailsBtn}
                  onPress={() => router.push(`/vehicle-details/${vehicle.id}`)}
                >
                  <Text style={styles.detailsBtnText}>View Details</Text>
                  <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                </TouchableOpacity>

                <View style={styles.actionGroup}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => openModal(vehicle)} accessibilityRole="button" accessibilityLabel="Edit vehicle">
                    <Ionicons name="create-outline" size={20} color="#6B7280" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => handleDelete(vehicle.id)} accessibilityRole="button" accessibilityLabel="Delete vehicle">
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )))}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => openModal()} accessibilityRole="button" accessibilityLabel="Add vehicle">
        <Ionicons name="add" size={36} color="#fff" />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <VehicleFormModal
        visible={isModalVisible}
        vehicle={editingVehicle}
        onClose={() => setIsModalVisible(false)}
        onSaved={() => {
          if (backOnSave === 'true') router.back();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#fff',
  },
  headerSide: {
    width: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#000',
    marginTop: -2, // Optical alignment
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  vehicleCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    marginBottom: 16,
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  vectorPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
  },
  vehicleInfo: {
    flex: 1,
    marginLeft: 16,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  vehiclePlate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 8,
  },
  serviceInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastServiceText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginLeft: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginRight: 4,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 60,
    right: 20,
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: '#E84E0F',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#E84E0F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
