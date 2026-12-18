import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingService, BookingResponseDTO } from '../services/bookingService';
import { queryKeys } from '../services/queryKeys';
import { useAuth } from '../context/auth_context';
import { formatTimeToBackend } from '../utils/date_utils';

/** Background refresh interval for the customer's booking list. */
const BOOKINGS_REFETCH_INTERVAL_MS = 30_000;

const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED', 'PENDING_PAYMENT', 'IN_PROGRESS'];

const sortByDateDesc = (data: BookingResponseDTO[]) =>
  [...data].sort((a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime());

/** The signed-in customer's bookings, newest first. Refreshes in the background. */
export function useCustomerBookings() {
  const { user } = useAuth();
  const userId = user?.userId;

  return useQuery({
    queryKey: queryKeys.bookings.byCustomer(userId ?? ''),
    queryFn: () => bookingService.getBookingsByCustomer(userId!, { skipCache: true }),
    enabled: !!userId,
    select: sortByDateDesc,
    refetchInterval: BOOKINGS_REFETCH_INTERVAL_MS,
  });
}

interface LiveQueryOptions {
  enabled?: boolean;
  /** Poll while enabled, e.g. while a details sheet is open. */
  refetchInterval?: number | false;
}

export function useBookingDetail(bookingId: string | undefined, { enabled = true, refetchInterval = false }: LiveQueryOptions = {}) {
  return useQuery({
    queryKey: queryKeys.bookings.detail(bookingId ?? ''),
    queryFn: () => bookingService.getBookingById(bookingId!, { skipCache: true }),
    enabled: enabled && !!bookingId,
    refetchInterval,
  });
}

export function useBookingStatusHistory(bookingId: string | undefined, { enabled = true, refetchInterval = false }: LiveQueryOptions = {}) {
  return useQuery({
    queryKey: queryKeys.bookings.statusHistory(bookingId ?? ''),
    queryFn: () => bookingService.getStatusHistory(bookingId!, { skipCache: true }),
    enabled: enabled && !!bookingId,
    refetchInterval,
  });
}

export function useAvailableSlots(centerId: string | undefined, date: string | undefined, packageId?: string) {
  return useQuery({
    queryKey: queryKeys.bookings.slots(centerId ?? '', date ?? '', packageId),
    queryFn: () => bookingService.getAvailableSlots(centerId!, date!, packageId),
    enabled: !!centerId && !!date,
    // Slots change as other customers book; always refetch when viewed.
    staleTime: 0,
  });
}

function useInvalidateBookings() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all }), [queryClient]);
}

export function useCancelBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (bookingId: string) => bookingService.cancelBooking(bookingId),
    onSuccess: invalidate,
  });
}

export function useRescheduleBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ bookingId, newDate, newTime }: { bookingId: string; newDate: string; newTime: string }) =>
      bookingService.rescheduleBooking(bookingId, newDate, formatTimeToBackend(newTime)),
    onSuccess: invalidate,
  });
}

export function useCreateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: bookingService.createBooking,
    onSuccess: invalidate,
  });
}

/**
 * Convenience hook with the same shape the old BookingContext exposed, backed by
 * React Query. Prefer the specific hooks above in new code.
 */
export function useBookings() {
  const bookingsQuery = useCustomerBookings();
  const cancelMutation = useCancelBooking();
  const rescheduleMutation = useRescheduleBooking();
  const invalidate = useInvalidateBookings();

  const bookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data]);
  const pendingBookings = useMemo(() => bookings.filter(b => ACTIVE_STATUSES.includes(b.status)), [bookings]);

  const { mutateAsync: cancelAsync } = cancelMutation;
  const { mutateAsync: rescheduleAsync } = rescheduleMutation;

  const cancelBooking = useCallback(async (bookingId: string) => {
    await cancelAsync(bookingId);
  }, [cancelAsync]);

  const rescheduleBooking = useCallback(async (bookingId: string, newDate: string, newTime: string) => {
    await rescheduleAsync({ bookingId, newDate, newTime });
  }, [rescheduleAsync]);

  const refreshBookings = useCallback(async () => {
    await invalidate();
  }, [invalidate]);

  return {
    bookings,
    pendingBookings,
    isLoading: bookingsQuery.isLoading,
    isRefetching: bookingsQuery.isRefetching,
    error: bookingsQuery.error,
    refreshBookings,
    cancelBooking,
    rescheduleBooking,
  };
}
