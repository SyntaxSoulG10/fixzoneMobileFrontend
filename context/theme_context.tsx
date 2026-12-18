import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ColorScheme, Theme, ThemeColors, themes } from '../constants/theme';
import { logger } from '../utils/logger';

export type AppearancePreference = 'system' | 'light' | 'dark';

/**
 * Dark mode is wired up end to end but stays off until every screen reads its
 * colors from the theme (many still hardcode light colors). While false, the
 * app always renders the light theme and the Appearance setting is hidden.
 */
export const DARK_MODE_ENABLED = false;

const PREFERENCE_KEY = 'appearancePreference';

interface ThemeContextType {
  theme: Theme;
  colors: ThemeColors;
  scheme: ColorScheme;
  isDark: boolean;
  /** The user's stored choice; only takes effect when DARK_MODE_ENABLED. */
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<AppearancePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(PREFERENCE_KEY)
      .then(stored => {
        if (stored === 'system' || stored === 'light' || stored === 'dark') {
          setPreferenceState(stored);
        }
      })
      .catch(e => logger.debug('Failed to load appearance preference', e));
  }, []);

  const setPreference = useCallback((next: AppearancePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(PREFERENCE_KEY, next).catch(e =>
      logger.debug('Failed to save appearance preference', e)
    );
  }, []);

  const scheme: ColorScheme = !DARK_MODE_ENABLED
    ? 'light'
    : preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preference;

  const value = useMemo<ThemeContextType>(() => {
    const theme = themes[scheme];
    return {
      theme,
      colors: theme.colors,
      scheme,
      isDark: scheme === 'dark',
      preference,
      setPreference,
    };
  }, [scheme, preference, setPreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

/**
 * Declares a theme-dependent style factory (typed like StyleSheet.create).
 * Define it at module level so its identity is stable:
 *
 *   const makeStyles = makeThemedStyles(({ colors }) => ({ card: { backgroundColor: colors.card } }));
 */
export function makeThemedStyles<T extends StyleSheet.NamedStyles<T>>(factory: (theme: Theme) => T) {
  return factory;
}

/**
 * Builds a StyleSheet from the active theme, rebuilt only when the theme changes.
 *
 *   const styles = useThemedStyles(makeStyles);
 */
export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(factory: (theme: Theme) => T): T {
  const { theme } = useTheme();
  return useMemo(() => StyleSheet.create(factory(theme)), [factory, theme]);
}
