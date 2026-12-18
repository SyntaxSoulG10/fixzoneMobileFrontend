import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';
import { useIsOffline } from '../../hooks/useIsOffline';

/** Slim banner pinned under the status bar while the device is offline. */
export default function OfflineBanner() {
  const offline = useIsOffline();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  if (!offline) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.container, { paddingTop: insets.top + 4 }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name="cloud-offline-outline" size={16} color={colors.onPrimary} />
      <Text style={styles.text}>You’re offline. Showing saved data.</Text>
    </View>
  );
}

const makeStyles = makeThemedStyles(({ colors }) => ({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
    backgroundColor: colors.text,
  },
  text: {
    marginLeft: 6,
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
}));
