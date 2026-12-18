import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'token';
const LEGACY_KEYS = ['token', 'user', 'userRole'];

// SecureStore is not available on web; fall back to AsyncStorage there.
const useSecureStore = Platform.OS !== 'web';

// In-memory copy so every API request does not hit the keychain.
let cachedToken: string | null | undefined;

export const tokenStorage = {
  async get(): Promise<string | null> {
    if (cachedToken !== undefined) return cachedToken;

    if (!useSecureStore) {
      cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
      return cachedToken;
    }

    let token = await SecureStore.getItemAsync(TOKEN_KEY);

    // One-time migration of tokens saved by older app versions in AsyncStorage.
    if (!token) {
      const legacy = await AsyncStorage.getItem(TOKEN_KEY);
      if (legacy) {
        await SecureStore.setItemAsync(TOKEN_KEY, legacy);
        await AsyncStorage.removeItem(TOKEN_KEY);
        token = legacy;
      }
    }

    cachedToken = token;
    return token;
  },

  async set(token: string): Promise<void> {
    cachedToken = token;
    if (useSecureStore) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    }
  },

  async clear(): Promise<void> {
    cachedToken = null;
    if (useSecureStore) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
    await AsyncStorage.multiRemove(LEGACY_KEYS);
  },
};
