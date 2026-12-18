import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { bookingService, BookingResponseDTO, BookingRequestDTO } from '../services/bookingService';
import { useAuth } from './auth_context';
import { clearCache, isSessionExpired } from '../services/api';
import { usePolling } from '../utils/usePolling';
import { logger } from '../utils/logger';

const BOOKINGS_POLL_INTERVAL_MS = 30_000;

interface BookingContextType {
  bookings: BookingResponseDTO[];
  addBooking: (data: BookingRequestDTO) => Promise<BookingResponseDTO>;
  cancelBooking: (bookingId: string) => Promise<void>;
  rescheduleBooking: (bookingId: string, newDate: string, newTime: string) => Promise<void>;
  completePayment: (bookingId: string, gatewaySessionId: string) => Promise<void>;
  pendingBookings: BookingResponseDTO[];
  isLoading: boolean;
  refreshBookings: () => Promise<void>;
  updateSingleBooking: (updatedBooking: BookingResponseDTO) => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

// Helper to convert "09:00 AM" to "09:00"
const formatTimeToBackend = (time: string) => {
  if (!time || !time.includes(' ')) return time;
  const [timePart, ampm] = time.split(' ');
  let [hours, minutes] = timePart.split(':');
  let hoursNum = parseInt(hours);
  if (ampm === 'PM' && hoursNum !== 12) hoursNum += 12;
  if (ampm === 'AM' && hoursNum === 12) hoursNum = 0;
  return `${hoursNum.toString().padStart(2, '0')}:${minutes}`;
};

export function BookingProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<BookingResponseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user: authUser } = useAuth();

  const fetchBookings = useCallback(async (isSilent = false) => {
    if (!authUser?.userId) {
      setBookings([]);
      if (!isSilent) setIsLoading(false);
      return;
    }
    try {
      if (!isSilent) setIsLoading(true);
      // Background refreshes must bypass the GET cache, otherwise they return stale data.
      const data = await bookingService.getBookingsByCustomer(authUser.userId, { skipCache: isSilent });
      const sorted = [...data].sort((a, b) => 
        new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime()
      );
      setBookings(prev => {
        if (JSON.stringify(prev) === JSON.stringify(sorted)) return prev;
        return sorted;
      });
    } catch (e: any) {
      if (isSessionExpired(e)) {
        setBookings([]);
        return;
      }
      logger.error('Failed to fetch bookings', e);
    } finally {
      if (!isSilent) setIsLoading(false);
    }
  }, [authUser?.userId]);

  const refreshBookings = useCallback(async () => {
    await clearCache();
    await fetchBookings(false);
  }, [fetchBookings]);

  const updateSingleBooking = useCallback((updatedBooking: BookingResponseDTO) => {
    setBookings(prev => {
      const idx = prev.findIndex(b => b.bookingId === updatedBooking.bookingId);
      if (idx === -1) return prev;
      if (JSON.stringify(prev[idx]) === JSON.stringify(updatedBooking)) return prev;
      const next = [...prev];
      next[idx] = updatedBooking;
      return next;
    });
  }, []);

  useEffect(() => {
    fetchBookings(false);
  }, [fetchBookings]);

  // Silently refresh bookings in the background while the app is in the foreground.
  const pollBookings = useCallback(() => {
    fetchBookings(true);
  }, [fetchBookings]);
  usePolling(pollBookings, BOOKINGS_POLL_INTERVAL_MS, !!authUser?.userId);

  const addBooking = async (data: BookingRequestDTO) => {
    try {
      const formattedData = {
        ...data,
        bookingTime: formatTimeToBackend(data.bookingTime)
      };
      const response = await bookingService.createBooking(formattedData);
      await fetchBookings(false);
      return response;
    } catch (e) {
      logger.error('Failed to add booking', e);
      throw e;
    }
  };

  const cancelBooking = async (bookingId: string) => {
    try {
      await bookingService.cancelBooking(bookingId);
      await fetchBookings(false);
    } catch (e) {
      logger.error('Failed to cancel booking', e);
      throw e;
    }
  };

  const rescheduleBooking = async (bookingId: string, newDate: string, newTime: string) => {
    try {
      const formattedTime = formatTimeToBackend(newTime);
      await bookingService.rescheduleBooking(bookingId, newDate, formattedTime);
      await fetchBookings(false);
    } catch (e) {
      logger.error('Failed to reschedule booking', e);
      throw e;
    }
  };

  const completePayment = async (bookingId: string, gatewaySessionId: string) => {
    try {
      await bookingService.completePayment(bookingId, gatewaySessionId);
      await fetchBookings(false);
    } catch (e) {
      logger.error('Failed to complete payment', e);
      throw e;
    }
  };

  const pendingBookings = React.useMemo(() => {
    return bookings.filter(b => 
      b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT' || b.status === 'IN_PROGRESS'
    );
  }, [bookings]);

  return (
    <BookingContext.Provider value={{ 
      bookings, 
      addBooking, 
      cancelBooking, 
      rescheduleBooking, 
      completePayment,
      pendingBookings,
      isLoading,
      refreshBookings,
      updateSingleBooking
    }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBookings must be used within a BookingProvider');
  }
  return context;
}
