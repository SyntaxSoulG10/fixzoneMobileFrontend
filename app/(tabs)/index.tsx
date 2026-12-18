import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, FlatList, TouchableOpacity, TouchableWithoutFeedback, Keyboard, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import HomeHeader from '../../components/home/HomeHeader';
import SearchBar from '../../components/home/SearchBar';
import PromoBanner from '../../components/home/PromoBanner';
import VehicleCard from '../../components/home/VehicleCard';
import ServiceCenterCard from '../../components/home/ServiceCenterCard';
import FilterBottomSheet, { FilterState } from '../../components/home/FilterBottomSheet';
import { useBookings, useCustomerBookings } from '../../hooks/useBookingQueries';
import { useUserVehicles } from '../../hooks/useVehicleQueries';
import { useNearbyServiceCenters, useTrustedCenters } from '../../hooks/useServiceCenterQueries';
import { getLastServiceDate } from '../../utils/date_utils';
import * as Location from 'expo-location';
import { calculateDistance } from '../../utils/location_utils';
import { applyFilters, extractFilterOptions } from '../../utils/filter_utils';
import { logger } from '../../utils/logger';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { SkeletonCard, SkeletonList } from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';

export default function HomeScreen() {
  const { pendingBookings } = useBookings();
  const vehiclesQuery = useUserVehicles();
  const bookingsQuery = useCustomerBookings();
  const vehicles = useMemo(() => vehiclesQuery.data ?? [], [vehiclesQuery.data]);
  const isLoadingVehicles = vehiclesQuery.isLoading;
  const vehicleLastServiceMap = useMemo(() => {
    const serviceMap: Record<string, string> = {};
    vehicles.forEach(vehicle => {
      serviceMap[vehicle.id] = getLastServiceDate(vehicle.id, bookingsQuery.data ?? [], vehicle.lastServiceDate);
    });
    return serviceMap;
  }, [vehicles, bookingsQuery.data]);
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    distance: '',
    vehicleType: '',
    price: '',
    availability: '',
  });

  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          return;
        }
        let location = await Location.getLastKnownPositionAsync({});
        if (!location) {
          location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        }
        if (location) setUserLocation(location);
      } catch {
        logger.debug('Location services unavailable on device');
      }
    };
    fetchLocation();
  }, []);

  const trustedQuery = useTrustedCenters();
  const trustedCenters = useMemo(() => trustedQuery.data ?? [], [trustedQuery.data]);
  const isLoadingTrusted = trustedQuery.isLoading;

  // Nearby centers load once the device location is known.
  const nearbyQuery = useNearbyServiceCenters(userLocation?.coords.latitude, userLocation?.coords.longitude);
  const nearbyCenters = useMemo(() => nearbyQuery.data ?? [], [nearbyQuery.data]);
  const isLoadingNearby = nearbyQuery.isLoading;
  const nearbyError = nearbyQuery.isError ? 'Unable to load service centers.' : null;

  useEffect(() => {
    if (trustedQuery.error) logger.error('Failed to fetch trusted centers', trustedQuery.error);
    if (nearbyQuery.error) logger.error('Failed to fetch nearby centers', nearbyQuery.error);
  }, [trustedQuery.error, nearbyQuery.error]);

  const { refetch: refetchVehicles } = vehiclesQuery;
  const { refetch: refetchTrusted } = trustedQuery;
  const { refetch: refetchNearby } = nearbyQuery;
  const hasLocation = !!userLocation;

  const refetchAll = useCallback(() => {
    const tasks: Promise<unknown>[] = [refetchVehicles(), refetchTrusted()];
    if (hasLocation) tasks.push(refetchNearby());
    return Promise.all(tasks);
  }, [refetchVehicles, refetchTrusted, refetchNearby, hasLocation]);

  useFocusEffect(
    useCallback(() => {
      refetchAll();
    }, [refetchAll])
  );

  const { refreshing: isRefreshing, onRefresh } = usePullToRefresh(refetchAll);

  const router = useRouter();

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    setIsFilterVisible(false);
  };

  const handleResetFilters = () => {
    setFilters({
      distance: '',
      vehicleType: '',
      price: '',
      availability: '',
    });
  };

  // Compute dynamic filters based on real data
  const allHomeCenters = useMemo(() => {
    const combined = [...nearbyCenters];
    trustedCenters.forEach(tc => {
      if (!combined.some(c => c.centerId === tc.centerId)) {
        combined.push(tc);
      }
    });
    return combined;
  }, [nearbyCenters, trustedCenters]);

  const { availableVehicles, availableServices } = useMemo(() => {
    return extractFilterOptions(allHomeCenters);
  }, [allHomeCenters]);

  // Filter nearby & trusted lists
  const filteredNearbyCenters = useMemo(() => {
    return applyFilters(nearbyCenters, filters, '', userLocation);
  }, [nearbyCenters, filters, userLocation]);

  const filteredTrustedCenters = useMemo(() => {
    return applyFilters(trustedCenters, filters, '', userLocation);
  }, [trustedCenters, filters, userLocation]);

  const getCentersWithDistance = <T extends any>(centers: T[]): T[] => {
    if (!userLocation) return centers;

    return [...centers].map((center: any) => {
      if (center.latitude && center.longitude) {
        const dist = calculateDistance(
          userLocation.coords.latitude,
          userLocation.coords.longitude,
          center.latitude,
          center.longitude
        );
        return { ...center, calculatedDistance: dist };
      }
      return center;
    }).sort((a: any, b: any) => {
      const distA = a.calculatedDistance ?? Infinity;
      const distB = b.calculatedDistance ?? Infinity;
      return distA - distB;
    });
  };

  const sortedTrustedCenters = getCentersWithDistance(filteredTrustedCenters);
  const sortedNearbyCenters = useMemo(() => {
    return getCentersWithDistance(filteredNearbyCenters);
  }, [filteredNearbyCenters, userLocation]);

  // Now nearbyCenters comes from the API and is already sorted by distance!
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.container}>
        <HomeHeader />
        <SearchBar
          onFilterPress={() => {
            router.push({ pathname: '/book', params: { filter: 'true' } });
          }}
          value=""
          onChangeText={() => { }}
          onFocus={() => {
            router.push({ pathname: '/book', params: { focus: 'true' } });
          }}
        />
        <ScrollView
          style={styles.flex1}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#E84E0F']} />}
        >
          <PromoBanner pendingBookings={pendingBookings} />

          {/* My Vehicles Section */}
          <View style={styles.vehiclesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Vehicles</Text>
              {!isLoadingVehicles && vehicles.length > 0 && (
                <TouchableOpacity
                  style={styles.rowCenter}
                  onPress={() => router.push({ pathname: '/vehicles', params: { add: 'true' } })}
                >
                  <Text style={styles.addText}>Add New</Text>
                  <View style={styles.addButtonCircle}>
                    <Ionicons name="add" size={18} color="white" />
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {isLoadingVehicles ? (
              <View style={styles.skeletonRow}>
                <SkeletonCard imageHeight={128} style={styles.skeletonCard} />
                <SkeletonCard imageHeight={128} style={styles.skeletonCard} />
              </View>
            ) : vehicles.length > 0 ? (
              <FlatList
                data={vehicles}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => router.push(`/vehicle-details/${item.id}`)}>
                    <VehicleCard
                      image={item.imageUrl || ''}
                      name={`${item.brand || ''} ${item.model || ''}`}
                      plate={item.plateNumber}
                      type={item.vehicleType}
                      lastService={vehicleLastServiceMap[item.id] || item.lastServiceDate || 'N/A'}
                    />
                  </TouchableOpacity>
                )}
              />
            ) : (
              <View style={styles.emptyVehiclesContainer}>
                <TouchableOpacity
                  onPress={() => router.push({ pathname: '/vehicles', params: { add: 'true' } })}
                  style={styles.addVehiclePlaceholder}
                >
                  <View style={styles.addPlaceholderIconContainer}>
                    <Ionicons name="add" size={32} color="#E84E0F" />
                  </View>
                  <Text style={styles.addPlaceholderTitle}>Add New Vehicle</Text>
                  <Text style={styles.addPlaceholderSubtitle}>
                    Add your vehicle here for smooth bookings
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View style={styles.trustedSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Trusted Service Centers</Text>
            </View>

            {isLoadingTrusted ? (
              <View style={styles.skeletonRow}>
                <SkeletonCard imageHeight={128} style={styles.skeletonCard} />
                <SkeletonCard imageHeight={128} style={styles.skeletonCard} />
              </View>
            ) : sortedTrustedCenters.length > 0 ? (
              <FlatList
                data={sortedTrustedCenters}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.centerId || Math.random().toString()}
                contentContainerStyle={{ paddingRight: 20 }}
                ItemSeparatorComponent={() => <View style={{ width: 16 }} />}
                renderItem={({ item }: { item: any }) => (
                  <ServiceCenterCard
                    {...item}
                    id={item.centerId}
                    location={item.address || ''}
                    calculatedDistance={item.calculatedDistance}
                    hideServedFor={true}
                  />
                )}
              />
            ) : (
              <Text style={{ color: '#6B7280', textAlign: 'center', marginVertical: 10 }}>
                You haven&apos;t visited any service centers yet.
              </Text>
            )}
          </View>

          {/* Nearby Service Centers Section */}
          <View style={styles.nearbySection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Nearby Service Centers</Text>
              <TouchableOpacity onPress={() => router.push('/book')}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {isLoadingNearby ? (
              <SkeletonList count={3} />
            ) : nearbyError ? (
              <ErrorState message={nearbyError} onRetry={() => refetchNearby()} />
            ) : sortedNearbyCenters.length > 0 ? (
              sortedNearbyCenters.map((center: any) => (
                <ServiceCenterCard
                  key={`nearby-${center.centerId}`}
                  {...center}
                  id={center.centerId}
                  location={center.address || ''}
                  variant="compact"
                  calculatedDistance={center.calculatedDistance}
                />
              ))
            ) : (
              <Text style={{ color: '#6B7280', textAlign: 'center', marginVertical: 10 }}>
                {nearbyCenters.length > 0
                  ? "No service centers match your filters."
                  : (!userLocation ? "Location access needed to find nearby centers." : "No service centers found within 15 km.")}
              </Text>
            )}
          </View>
        </ScrollView>

        <FilterBottomSheet
          visible={isFilterVisible}
          onClose={() => setIsFilterVisible(false)}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
          initialFilters={filters}
          availableVehicles={availableVehicles}
          availableServices={availableServices}
        />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  skeletonRow: {
    flexDirection: 'row',
  },
  skeletonCard: {
    width: 256,
    marginRight: 16,
    marginBottom: 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex1: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#111827',
  },
  vehiclesSection: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addText: {
    color: '#F97316',
    fontWeight: 'bold',
    marginRight: 8,
  },
  addButtonCircle: {
    backgroundColor: '#F97316',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyVehiclesContainer: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  quickFiltersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 8,
  },
  quickFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  quickFilterChipActive: {
    backgroundColor: '#E84E0F',
    borderColor: '#E84E0F',
  },
  quickFilterText: {
    marginLeft: 4,
    color: '#E84E0F',
    fontWeight: '600',
    fontSize: 12,
  },
  quickFilterTextActive: {
    color: '#FFFFFF',
  },
  addVehiclePlaceholder: {
    width: 256,
    height: 210,
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  addPlaceholderIconContainer: {
    width: 64,
    height: 64,
    backgroundColor: '#FFEDD5',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#FED7AA',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  addPlaceholderTitle: {
    color: '#7C2D12',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
  },
  addPlaceholderSubtitle: {
    color: 'rgba(234, 88, 12, 0.8)',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  trustedSection: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  nearbySection: {
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 32,
  },
  viewAllText: {
    color: '#F97316',
    fontWeight: 'bold',
  },
});
