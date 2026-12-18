/**
 * Central React Query key factory. Keys are hierarchical so a whole group can be
 * invalidated at once, e.g. `queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all })`.
 */
export const queryKeys = {
  bookings: {
    all: ['bookings'] as const,
    byCustomer: (customerId: string) => ['bookings', 'customer', customerId] as const,
    detail: (bookingId: string) => ['bookings', 'detail', bookingId] as const,
    statusHistory: (bookingId: string) => ['bookings', 'statusHistory', bookingId] as const,
    slots: (centerId: string, date: string, packageId?: string) =>
      ['bookings', 'slots', centerId, date, packageId ?? null] as const,
  },
  vehicles: {
    all: ['vehicles'] as const,
    byUser: (userId: string) => ['vehicles', 'user', userId] as const,
    detail: (vehicleId: string) => ['vehicles', 'detail', vehicleId] as const,
  },
  serviceCenters: {
    all: ['serviceCenters'] as const,
    list: (page: number, size: number) => ['serviceCenters', 'list', page, size] as const,
    nearby: (lat: number, lng: number, radius: number) => ['serviceCenters', 'nearby', lat, lng, radius] as const,
    detail: (centerId: string) => ['serviceCenters', 'detail', centerId] as const,
    trusted: (customerId: string) => ['serviceCenters', 'trusted', customerId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    inbox: ['notifications', 'inbox'] as const,
    archived: ['notifications', 'archived'] as const,
  },
};
