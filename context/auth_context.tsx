import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService, LoginRequest, LoginResponse, RegisterRequest } from '../services/authService';
import { setUnauthorizedListener, clearCache } from '../services/api';
import { notificationService, registerForPushNotificationsAsync } from '../services/notificationService';
import { tokenStorage } from '../utils/tokenStorage';
import { queryClient } from '../services/queryClient';
import { logger } from '../utils/logger';

/** The signed-in user's profile. The auth token is kept separately in secure storage. */
export type AuthUser = Omit<LoginResponse, 'token'>;

const USER_KEY = 'user';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  login: (credentials: LoginRequest) => Promise<void>;
  signup: (data: RegisterRequest) => Promise<void>;
  updateAuthUser: (newData: Partial<AuthUser>) => void;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function stripToken({ token: _token, ...profile }: LoginResponse): AuthUser {
  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Prevents several failing requests from each showing a "Session Expired" alert.
  const sessionExpiredHandled = useRef(false);

  /** Removes all locally stored auth state. Used by both logout and session expiry. */
  const clearSession = useCallback(async () => {
    await clearCache();
    // Drop all cached server data so the next user never sees the previous user's data.
    queryClient.clear();
    await tokenStorage.clear();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const startSession = async (response: LoginResponse) => {
    const profile = stripToken(response);
    await tokenStorage.set(response.token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(profile));
    sessionExpiredHandled.current = false;
    setUser(profile);
    setIsAuthenticated(true);
  };

  const updateAuthUser = useCallback((newData: Partial<AuthUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...newData };
      AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const token = await tokenStorage.get();
      if (!token) return;
      const remoteProfile = await authService.getProfile();
      if (remoteProfile) {
        const full = `${remoteProfile.firstName || ''} ${remoteProfile.secondName || ''}`.trim();
        updateAuthUser({
          fullName: full || remoteProfile.email,
          phone: remoteProfile.phoneNumber,
          profilePictureUrl: remoteProfile.profilePictureUrl,
        });
      }
    } catch (e) {
      logger.debug('Background profile sync skipped:', e);
    }
  }, [updateAuthUser]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const syncPushToken = async () => {
      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await notificationService.savePushToken(token);
        }
      } catch (e) {
        logger.debug('Push token sync skipped:', e);
      }
    };
    syncPushToken();
  }, [isAuthenticated]);

  useEffect(() => {
    setUnauthorizedListener(() => {
      if (sessionExpiredHandled.current) return;
      sessionExpiredHandled.current = true;

      clearSession();
      setError('Session expired. Please log in again.');
      Alert.alert(
        'Session Expired',
        'Your session is no longer valid. Please log in again.',
        [{ text: 'OK' }],
        { cancelable: false }
      );
    });

    const checkAuth = async () => {
      try {
        const [storedUser, token] = await Promise.all([
          AsyncStorage.getItem(USER_KEY),
          tokenStorage.get(),
        ]);
        if (storedUser && token) {
          const parsed = JSON.parse(storedUser) as LoginResponse | AuthUser;
          // Older app versions stored the token inside the user object; drop it.
          const profile = 'token' in parsed ? stripToken(parsed as LoginResponse) : parsed;
          if ('token' in parsed) {
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(profile));
          }
          setUser(profile);
          setIsAuthenticated(true);
          // Sync fresh profile from database in background
          refreshProfile();
        } else if (storedUser || token) {
          // Partial state (e.g. token missing) is not a valid session.
          await tokenStorage.clear();
        }
      } catch (e) {
        logger.error('Failed to load auth state', e);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();

    return () => {
      setUnauthorizedListener(null);
    };
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (credentials: LoginRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.login(credentials);
      await startSession(response);
    } catch (e: any) {
      setError(e?.message || 'Login failed');
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: RegisterRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.registerCustomer(data);
      await startSession(response);
    } catch (e: any) {
      setError(e?.message || 'Signup failed');
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await clearSession();
      setError(null);
    } catch (e) {
      logger.error('Logout failed', e);
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, signup, updateAuthUser, refreshProfile, logout, error, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
